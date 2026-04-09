/**
 * cart-manager.js - 購物車核心模組（完全獨立，可被任何頁面引用）
 * 功能：購物車增刪改查 + localStorage 同步 + 金額計算 + 優惠券
 */
(function(window, $) {
    'use strict';

    const CONFIG = {
        API_BASE: 'http://localhost:8080/api',
        STORAGE_KEY: 'fruit_cart',
        COUPON_KEY: 'fruit_coupon'
    };

    // 內部狀態（私有）
    let state = {
        cart: [],
        activeCode: null,
        couponData: null,
        productsCache: []
    };

    // 回調函數（讓頁面可以自訂渲染邏輯）
    let callbacks = {
        onCartChange: [],
        onRender: [],
        onCheckoutSuccess: [],
        onCheckoutError: []
    };

    // ========== 公開 API ==========
    const CartManager = {
        // 初始化
        init: function(options = {}) {
            // 載入 localStorage
            state.cart = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY)) || [];
            state.activeCode = localStorage.getItem(CONFIG.COUPON_KEY) || null;
            
            // 註冊回調
            if (options.onCartChange) callbacks.onCartChange.push(options.onCartChange);
            if (options.onRender) callbacks.onRender.push(options.onRender);
            if (options.onCheckoutSuccess) callbacks.onCheckoutSuccess.push(options.onCheckoutSuccess);
            if (options.onCheckoutError) callbacks.onCheckoutError.push(options.onCheckoutError);
            
            // 監聽跨頁面同步
            window.addEventListener('storage', handleStorageChange);
            
            // 預載商品快取
            preloadProducts();
            
            return CartManager;
        },

        // 取得購物車內容
        getCart: function() { return [...state.cart]; },
        getCoupon: function() { return state.activeCode; },
        
        // 加入商品
        addToCart: function(productId, quantity = 1) {
            const existing = state.cart.find(item => item.id === productId);
            if (existing) {
                existing.quantity += quantity;
            } else {
                state.cart.push({ id: productId, quantity });
            }
            saveAndNotify();
        },

        // 更新數量
        updateQuantity: function(productId, newQuantity) {
            const item = state.cart.find(c => c.id === productId);
            if (!item) return;
            if (newQuantity <= 0) {
                CartManager.removeFromCart(productId);
            } else {
                item.quantity = newQuantity;
                saveAndNotify();
            }
        },

        // 移除商品
        removeFromCart: function(productId) {
            state.cart = state.cart.filter(c => c.id !== productId);
            saveAndNotify();
        },

        // 清空購物車
        clearCart: function() {
            state.cart = [];
            state.activeCode = null;
            state.couponData = null;
            saveAndNotify();
        },

        // 套用優惠碼
        applyCoupon: function(code, onSuccess, onError) {
            if (!code) return;
            $.ajax({
                url: CONFIG.API_BASE + '/coupons/validate',
                method: 'POST',
                contentType: 'application/json',
                data: JSON.stringify({ code })
            })
            .done(function(res) {
                if (res.success) {
                    state.activeCode = code;
                    state.couponData = res.data;
                    localStorage.setItem(CONFIG.COUPON_KEY, code);
                    if (onSuccess) onSuccess(res.data);
                } else {
                    state.activeCode = null;
                    state.couponData = null;
                    if (onError) onError(res.message);
                }
                notifyChange();
            })
            .fail(function(xhr) {
                console.error('[Coupon] 驗證失敗', xhr);
                if (onError) onError('伺服器連線失敗');
            });
        },

        // 結帳
        checkout: function(onSuccess, onError) {
            if (state.cart.length === 0) {
                if (onError) onError('購物車是空的');
                return;
            }
            const payload = {
                items: state.cart.map(c => ({ id: c.id, quantity: c.quantity })),
                couponCode: state.activeCode || null
            };
            $.ajax({
                url: CONFIG.API_BASE + '/orders/checkout',
                method: 'POST',
                contentType: 'application/json',
                data: JSON.stringify(payload)
            })
            .done(function(res) {
                if (res.success) {
                    CartManager.clearCart();
                    if (onSuccess) onSuccess(res);
                } else {
                    if (onError) onError(res.message);
                }
            })
            .fail(function(xhr) {
                console.error('[Checkout] 失敗', xhr);
                if (onError) onError('結帳失敗，請稍後再試');
            });
        },

        // 計算金額（供頁面渲染用）
        calculateTotals: function() {
            let subtotal = 0;
            state.cart.forEach(item => {
                const p = findProduct(item.id);
                if (p) subtotal += p.price * item.quantity;
            });
            
            let discount = 0;
            if (state.couponData && state.activeCode && subtotal >= state.couponData.minSpend) {
                discount = state.couponData.type === 'FIXED'
                    ? parseFloat(state.couponData.value)
                    : Math.round(subtotal * parseFloat(state.couponData.value) / 100);
                discount = Math.min(discount, subtotal);
            }
            
            return {
                subtotal,
                discount,
                total: Math.max(0, subtotal - discount),
                count: state.cart.reduce((sum, item) => sum + item.quantity, 0)
            };
        },

        // 渲染購物車（需要頁面提供 DOM 選擇器）
        renderCart: function(options = {}) {
            const {
                listSelector = '#cartList',
                countSelector = '#cartCount',
                subtotalSelector = '#subtotalAmount',
                totalSelector = '#totalAmount',
                discountRowSelector = '#discountRow',
                couponNameSelector = '#couponName',
                discountAmountSelector = '#discountAmount',
                emptyMsg = '購物車是空的'
            } = options;

            const $list = $(listSelector).empty();
            const totals = CartManager.calculateTotals();

            // 渲染商品列表
            state.cart.forEach(item => {
                const p = findProduct(item.id);
                if (!p) return;
                const lineTotal = p.price * item.quantity;
                $list.append(`
                    <li class="flex py-4 items-center">
                        <img src="${p.imageUrl}" alt="${p.name}" class="h-16 w-16 rounded object-cover border">
                        <div class="ml-4 flex-1">
                            <p class="font-bold text-gray-800 text-sm">${p.name}</p>
                            <div class="flex justify-between items-center mt-2">
                                <div class="flex border rounded text-xs">
                                    <button class="qty-btn px-2 py-1" data-id="${item.id}" data-change="-1">-</button>
                                    <span class="px-3 py-1 bg-gray-50 font-bold">${item.quantity}</span>
                                    <button class="qty-btn px-2 py-1" data-id="${item.id}" data-change="1">+</button>
                                </div>
                                <span class="font-bold text-sm">$${lineTotal}</span>
                            </div>
                        </div>
                    </li>
                `);
            });

            // 空購物車提示
            if (state.cart.length === 0) {
                $list.append(`<p class="text-center py-20 text-gray-400 text-sm">${emptyMsg}</p>`);
            }

            // 更新金額顯示
            if (countSelector) $(countSelector).text(totals.count).toggleClass('hidden', totals.count === 0);
            if (subtotalSelector) $(subtotalSelector).text(`$${totals.subtotal}`);
            if (totalSelector) $(totalSelector).text(`$${totals.total}`);
            
            // 優惠券顯示
            if (discountRowSelector && state.couponData && state.activeCode && totals.discount > 0) {
                $(discountRowSelector).removeClass('hidden');
                if (couponNameSelector) $(couponNameSelector).text(state.couponData.name);
                if (discountAmountSelector) $(discountAmountSelector).text(`-$${totals.discount}`);
            } else if (discountRowSelector) {
                $(discountRowSelector).addClass('hidden');
            }

            // 觸發渲染回調
            callbacks.onRender.forEach(cb => { if (typeof cb === 'function') cb(totals); });
        },

        // 重新載入商品快取
        refreshProductsCache: function() {
            preloadProducts();
        },

        // 綁定通用事件（數量調整、優惠碼、結帳）
        bindEvents: function(options = {}) {
            // 數量調整按鈕
            $(document).off('click.cart', '.qty-btn').on('click.cart', '.qty-btn', function() {
                const id = parseInt($(this).data('id'));
                const change = parseInt($(this).data('change'));
                const item = state.cart.find(c => c.id === id);
                if (item) CartManager.updateQuantity(id, item.quantity + change);
            });

            // 優惠碼套用
            if (options.applyCouponBtn && options.couponInput) {
                $(options.applyCouponBtn).off('click.cart').on('click.cart', function() {
                    const code = $(options.couponInput).val().trim().toUpperCase();
                    CartManager.applyCoupon(code,
                        function(data) { if (options.couponMsg) $(options.couponMsg).text('✓ 套用成功：' + data.name).removeClass('hidden text-red-500').addClass('text-green-600'); },
                        function(msg) { if (options.couponMsg) $(options.couponMsg).text('✗ ' + msg).removeClass('hidden text-green-600').addClass('text-red-500'); }
                    );
                });
            }

            // 結帳按鈕
            if (options.checkoutBtn) {
                $(options.checkoutBtn).off('click.cart').on('click.cart', function() {
                    const $btn = $(this);
                    $btn.prop('disabled', true).text('處理中...');
                    CartManager.checkout(
                        function(res) { 
                            if (options.onCheckoutSuccess) options.onCheckoutSuccess(res);
                        },
                        function(msg) { 
                            alert('結帳失敗：' + msg); 
                            $btn.prop('disabled', false).text('前往結帳');
                        }
                    );
                });
            }
        }
    };

    // ========== 內部函數（私有） ==========
    function findProduct(id) {
        return state.productsCache.find(p => p.id === id);
    }

    function preloadProducts() {
        $.ajax({ url: CONFIG.API_BASE + '/products', method: 'GET' })
            .done(function(res) {
                if (res.success) {
                    state.productsCache = res.data;
                    notifyChange(); // 商品載入後通知頁面重新渲染
                }
            });
    }

    function saveAndNotify() {
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state.cart));
        localStorage.setItem(CONFIG.COUPON_KEY, state.activeCode || '');
        notifyChange();
    }

    function notifyChange() {
        callbacks.onCartChange.forEach(cb => {
            if (typeof cb === 'function') cb({
                cart: [...state.cart],
                coupon: state.activeCode,
                totals: CartManager.calculateTotals()
            });
        });
    }

    function handleStorageChange(e) {
        // 當其他頁面修改 localStorage 時同步
        if (e.key === CONFIG.STORAGE_KEY) {
            state.cart = JSON.parse(e.newValue) || [];
            notifyChange();
        }
        if (e.key === CONFIG.COUPON_KEY) {
            state.activeCode = e.newValue || null;
            notifyChange();
        }
    }

    // 暴露到全域
    window.CartManager = CartManager;

})(window, jQuery);