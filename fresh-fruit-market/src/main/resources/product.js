// product.js - 商品頁邏輯（不碰購物車核心，只呼叫 CartManager）
const API_BASE = 'http://localhost:8080/api';

// 商品靜態介紹資料
const PRODUCT_INFO = {
    1: {
        features: ['清脆爽口，甜度 14 Brix 以上', '無打蠟處理，可安心食用', '富含膳食纖維與維生素 C'],
        origin:   ['產地：中國 煙台', '採收季節：10月 – 次年4月', '品種：富士（Fuji）'],
        storage:  ['冷藏保存 2–4 週', '避免與乙烯氣體水果並放', '切開後需冷藏並儘早食用'],
    },
    2: {
        features: ['熟成後香氣濃郁，糖分高', '富含鉀、B6 及天然果糖', '免削皮，攜帶方便'],
        origin:   ['產地：菲律賓 棉蘭老島', '採收季節：全年供應', '品種：卡文迪許（Cavendish）'],
        storage:  ['室溫陰涼處保存', '皮變黃後可放冰箱延長1週', '避免與蘋果放在一起'],
    },
    3: {
        features: ['香氣濃郁，季節限定品項', '顆粒飽滿，酸甜比例絕佳', '富含花青素與維生素 C'],
        origin:   ['產地：台灣 苗栗大湖', '採收季節：12月 – 次年4月', '品種：豐香、桃薰'],
        storage:  ['冷藏 2–3 天內食用', '勿清洗後再存放', '放入密封容器避免吸味'],
    },
    4: {
        features: ['果肉細緻金黃，甜度高', '不需泡鹽水，纖維少', '富含維生素 B1 及錳'],
        origin:   ['產地：台灣 屏東、台南', '採收季節：4月 – 9月', '品種：金鑽 17號'],
        storage:  ['室溫放置至完全熟成', '切開後密封冷藏 3 天', '避免陽光直射'],
    },
};

const CATEGORY_MAP = { classic: '經典水果', tropical: '熱帶水果', berry: '漿果類' };

let currentProduct = null;
let quantity = 1;

$(document).ready(function () {
    
    // ========== 1. 初始化購物車模組 ==========
    CartManager.init({
        onCartChange: function(state) {
            CartManager.renderCart(getCartRenderOptions());
        }
    });

    // ========== 2. 渲染初始購物車 ==========
    CartManager.renderCart(getCartRenderOptions());

    // ========== 3. 綁定購物車通用事件 ==========
    CartManager.bindEvents({
        applyCouponBtn: '#applyCoupon',
        couponInput: '#couponInput',
        couponMsg: '#couponMsg',
        checkoutBtn: '#checkoutBtn',
        onCheckoutSuccess: function(res) {
            $('#checkoutModal').removeClass('hidden');
            $('#cartSidebar').fadeOut(200);
        }
    });

    // ========== 4. 載入商品詳情（商品頁特有） ==========
    const params = new URLSearchParams(window.location.search);
    const id = parseInt(params.get('id'));

    if (!id) { showError(); return; }

    loadProduct(id);

    function loadProduct(productId) {
        $.ajax({ url: API_BASE + `/products/${productId}`, method: 'GET' })
            .done(function (res) {
                if (res.success && res.data) {
                    currentProduct = res.data;
                    renderProduct(res.data);
                    CartManager.refreshProductsCache(); // 確保購物車有最新商品資料
                } else {
                    showError();
                }
            })
            .fail(function (xhr) {
                console.error('[product.js] GET /products/' + productId + ' 失敗', xhr);
                showError();
            });
    }

    function renderProduct(p) {
        document.title = `${p.name} | 鮮果園`;
        $('#breadcrumbName').text(p.name);
        $('#productImage').attr('src', p.imageUrl).attr('alt', p.name);
        $('#productName').text(p.name);
        $('#productDescription').text(p.description);
        $('#productPrice').text(`$${p.price}`);
        $('#categoryBadge').text(CATEGORY_MAP[p.category] || p.category);

        // 庫存標籤
        if (p.stock > 10) {
            $('#stockBadge').text('庫存充足').addClass('bg-green-100 text-green-700');
        } else if (p.stock > 0) {
            $('#stockBadge').text(`僅剩 ${p.stock} 份`).addClass('bg-orange-100 text-orange-600');
        } else {
            $('#stockBadge').text('暫時缺貨').addClass('bg-red-100 text-red-500');
            $('#addToCartBtn').prop('disabled', true).addClass('opacity-50 cursor-not-allowed');
        }

        // 靜態介紹資料
        const info = PRODUCT_INFO[p.id] || {
            features: ['新鮮採摘', '嚴格品質把關', '產地直送'],
            origin:   ['台灣優質產地', '嚴選合作果農'],
            storage:  ['請依商品標示保存', '開封後儘早食用'],
        };

        info.features.forEach(f =>
            $('#productFeatures').append(`<li class="flex items-start gap-2"><i class="fa-solid fa-check text-brand-green mt-0.5 flex-shrink-0"></i>${f}</li>`)
        );
        info.origin.forEach(o =>
            $('#productOrigin').append(`<li class="flex items-start gap-2"><i class="fa-solid fa-location-dot text-brand-green mt-0.5 flex-shrink-0"></i>${o}</li>`)
        );
        info.storage.forEach(s =>
            $('#productStorage').append(`<li class="flex items-start gap-2"><i class="fa-solid fa-snowflake text-blue-400 mt-0.5 flex-shrink-0"></i>${s}</li>`)
        );

        $('#loadingState').addClass('hidden');
        $('#productDetail').removeClass('hidden');
    }

    function showError() {
        $('#loadingState').addClass('hidden');
        $('#errorState').removeClass('hidden');
    }

    // ========== 5. 事件：數量加減（商品頁特有） ==========
    $('#qtyMinus').click(function () {
        if (quantity > 1) { quantity--; $('#qtyDisplay').text(quantity); }
    });

    $('#qtyPlus').click(function () {
        quantity++;
        $('#qtyDisplay').text(quantity);
    });

    // ========== 6. 事件：加入購物車（商品頁特有） ==========
    $('#addToCartBtn').click(function () {
        if (!currentProduct) return;
        CartManager.addToCart(currentProduct.id, quantity);
        showToast(`已加入 ${quantity} 份到購物車`);
    });

    // ========== 7. UI 控制 ==========
    $('#cartBtn').click(() => $('#cartSidebar').fadeIn(200));
    $('#closeCartBtn, #closeCartOverlay').click(() => $('#cartSidebar').fadeOut(200));
    $('#closeModalBtn').click(() => {
        $('#checkoutModal').addClass('hidden');
        $('#cartSidebar').fadeOut(200);
    });

    // 清空購物車（product.html 也需要這個按鈕）
    $('#clearCartBtn').click(function () {
        if (CartManager.getCart().length === 0) {
            showToast('購物車已是空的');
            return;
        }
        if (!confirm('確定要清空購物車嗎？')) return;
        CartManager.clearCart();
        showToast('購物車已清空');
    });

    // ========== 工具函數 ==========
    function getCartRenderOptions() {
        return {
            listSelector: '#cartList',
            countSelector: '#cartCount',
            subtotalSelector: '#subtotalAmount',
            totalSelector: '#totalAmount',
            discountRowSelector: '#discountRow',
            couponNameSelector: '#couponName',
            discountAmountSelector: '#discountAmount'
        };
    }

    function showToast(msg) {
        $('#toast span').text(msg);
        $('#toast').addClass('show').removeClass('hidden');
        setTimeout(() => $('#toast').removeClass('show'), 2000);
    }
});