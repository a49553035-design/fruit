// script.js - 首頁邏輯（不碰購物車核心，只呼叫 CartManager）
$(document).ready(function () {
    
    // ========== 1. 初始化輪播圖 ==========
    $('.hero-slider').slick({
        dots: true, infinite: true, speed: 800, fade: true,
        autoplay: true, autoplaySpeed: 5000,
        prevArrow: '<button type="button" class="slick-prev"></button>',
        nextArrow: '<button type="button" class="slick-next"></button>'
    });

    // ========== 2. 初始化購物車模組 ==========
    CartManager.init({
        onCartChange: function(state) {
            // 購物車變更時，自動重新渲染
            CartManager.renderCart(getCartRenderOptions());
        }
    });

    // ========== 3. 渲染初始購物車 ==========
    CartManager.renderCart(getCartRenderOptions());

    // ========== 4. 綁定購物車通用事件 ==========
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

    // ========== 5. 商品列表邏輯（首頁特有） ==========
    function loadProducts(category) {
        const url = (category && category !== 'all')
            ? `/products?category=${category}` : '/products';
        $('#productGrid').html('<p class="col-span-4 text-center py-20 text-gray-400">載入中...</p>');

        $.ajax({ url: 'http://localhost:8080/api' + url, method: 'GET' })
            .done(function (res) {
                if (res.success) {
                    renderProducts(res.data);
                    CartManager.refreshProductsCache(); // 更新商品快取
                } else {
                    showGridError('無法載入商品：' + res.message);
                }
            })
            .fail(function (xhr) {
                console.error('[API] GET /products 失敗', xhr);
                showGridError('無法連線至伺服器');
            });
    }

    function renderProducts(list) {
        const $grid = $('#productGrid').empty();
        if (!list || list.length === 0) {
            $grid.html('<p class="col-span-4 text-center py-20 text-gray-400">此分類目前沒有商品</p>');
            return;
        }
        list.forEach(p => {
            $grid.append(`
                <div class="product-card bg-white rounded-2xl overflow-hidden border border-gray-100 flex flex-col cursor-pointer" data-id="${p.id}">
                    <div class="h-48 bg-gray-50 overflow-hidden">
                        <img src="${p.imageUrl}" alt="${p.name}" class="w-full h-full object-cover transition duration-300 hover:scale-105">
                    </div>
                    <div class="p-5 flex-grow flex flex-col">
                        <h3 class="font-bold text-lg text-gray-800 hover:text-brand-darkGreen transition">${p.name}</h3>
                        <p class="text-gray-400 text-sm mb-4">${p.description}</p>
                        <div class="flex justify-between items-center mt-auto">
                            <span class="text-xl font-bold text-brand-orange">$${p.price}</span>
                            <button class="add-to-cart bg-green-50 text-brand-darkGreen px-4 py-2 rounded-lg font-bold hover:bg-green-100 transition" data-id="${p.id}">加入</button>
                        </div>
                    </div>
                </div>
            `);
        });
    }

    function showGridError(msg) {
        $('#productGrid').html(`<p class="col-span-4 text-center py-20 text-red-400">${msg}</p>`);
    }

    // ========== 6. 事件：加入購物車（首頁特有） ==========
    $(document).on('click', '.add-to-cart', function (e) {
        e.stopPropagation();
        const id = parseInt($(this).data('id'));
        CartManager.addToCart(id, 1);
        showToast('已加入購物車');
    });

    // 卡片點擊 → 商品頁
    $(document).on('click', '.product-card', function () {
        const id = $(this).data('id');
        window.location.href = `product.html?id=${id}`;
    });

    // ========== 7. 分類篩選 ==========
    $('.filter-btn').click(function () {
        $('.filter-btn').removeClass('active');
        $(this).addClass('active');
        loadProducts($(this).data('category'));
    });

    // ========== 8. UI 控制 ==========
    $('#cartBtn').click(() => $('#cartSidebar').fadeIn(200));
    $('#closeCartBtn, #closeCartOverlay').click(() => $('#cartSidebar').fadeOut(200));
    $('#closeModalBtn').click(() => {
        $('#checkoutModal').addClass('hidden');
        $('#cartSidebar').fadeOut(200);
    });

    // 清空購物車
    $('#clearCartBtn').click(function () {
        if (CartManager.getCart().length === 0) {
            showToast('購物車已是空的');
            return;
        }
        if (!confirm('確定要清空購物車嗎？')) return;
        CartManager.clearCart();
        showToast('購物車已清空');
    });

    // 電子報訂閱
    $('#subscribeForm').submit(function(e) {
        e.preventDefault();
        const email = $('#subscribeEmail').val();
        if (email) { showToast('訂閱成功！'); $('#subscribeEmail').val(''); }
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

    // ========== 啟動 ==========
    loadProducts('all');
});