$(document).ready(function () {
    // 确保window.galleryInit在全局作用域初始化
    window.galleryInit = window.galleryInit || {};
    
    $(function() {
        // 图片缓存对象
        const imageCache = new Map();
        // 预加载队列
        const preloadQueue = new Set();
        // 正在预加载的图片数量
        let loadingCount = 0;
        // 最大并发预加载数量
        const MAX_CONCURRENT_LOADS = 3;
        // 视口下方向下延伸的预加载区域高度（像素）
        const PRELOAD_THRESHOLD = 1000;
        
        // 初始化lazyload插件
        function initLazyLoad() {
            // 配置并初始化lazyload插件
            $('.lazyload').lazyload({
                threshold: 200, // 图片距离视口200px时开始加载
                effect: 'fadeIn', // 加载时使用淡入效果
                appear: function() {
                    // 图片即将出现时的回调，移除opacity设置避免半透明效果
                    $(this).css('opacity', '1');
                },
                load: function() {
                    // 图片加载完成时的回调
                    $(this).css('opacity', '1');
                    // 从预加载队列中移除
                    if (preloadQueue && $(this).data('original')) {
                        preloadQueue.delete($(this).data('original'));
                    }
                }
            });
        }
        
        // 初始化滚动事件，用于预加载视口附近的缩略图
        function initScrollPreload() {
            // 节流处理滚动事件，避免频繁触发
            let throttleTimer;
            $(window).on('scroll', function() {
                if (throttleTimer) {
                    clearTimeout(throttleTimer);
                }
                
                throttleTimer = setTimeout(function() {
                    // 获取视口底部位置
                    const viewportBottom = $(window).scrollTop() + $(window).height() + PRELOAD_THRESHOLD;
                    
                    // 查找所有未加载且在预加载区域内的图片
                    $('.lazyload[data-original]:not([src])').each(function() {
                        const img = $(this);
                        const imgTop = img.offset().top;
                        
                        // 图片进入预加载区域
                        if (imgTop < viewportBottom) {
                            const src = img.data('original');
                            
                            // 检查是否已经在加载队列中
                            if (preloadQueue && !preloadQueue.has(src)) {
                                preloadQueue.add(src);
                            }
                        }
                    });
                }, 100); // 每100ms检查一次
            });
            
            // 初始加载时触发一次滚动事件
            setTimeout(function() {
                $(window).trigger('scroll');
            }, 100);
        }
        
        // 图片加载事件处理
        function setupImageLoadEvents() {
            // 监听所有图片的加载错误
            $(document).on('error', 'img', function() {
                // 设置占位图
                $(this).attr('src', 'static/img/placeholder.png');
            });
        }
    
        // 独立的图片加载函数
        function loadImageNow(img) {
            const src = img.data('src');
            if (!src) return;
            
            // 检查是否已缓存
            if (imageCache && imageCache.has(src)) {
                img.attr('src', src);
                img.css('display', 'block');
                img.css({
                    'max-width': '100%',
                    'max-height': '90vh',
                    'object-fit': 'contain'
                });
                img.closest('.carousel-item').find('.loader').hide();
                return;
            }
            
            const item = img.closest('.carousel-item');
            item.find('.loader').show();
            
            const tempImg = new Image();
            tempImg.onload = function() {
                if (imageCache) {
                    imageCache.set(src, true); // 存入缓存
                }
                img.attr('src', src);
                img.css('display', 'block');
                img.css({
                    'max-width': '100%',
                    'max-height': '90vh',
                    'object-fit': 'contain'
                });
                item.find('.loader').hide();
            };
            tempImg.onerror = function() {
                console.error('大图加载失败:', src);
                img.attr('src', 'static/img/placeholder.png');
                img.css('display', 'block');
                img.css({
                    'max-width': '100%',
                    'max-height': '90vh',
                    'object-fit': 'contain'
                });
                item.find('.loader').hide();
            };
            tempImg.src = src;
        }
    
        // 实现initModalEvents函数，用于按需加载大图
        function initModalEvents() {
            // 预加载当前显示图片的前后各一张图片
            function preloadAdjacentImages(currentIndex) {
                const totalItems = $('#galleryModalContent .carousel-item').length;
                
                // 预加载上一张和下一张图片
                const prevIndex = (currentIndex - 1 + totalItems) % totalItems;
                const nextIndex = (currentIndex + 1) % totalItems;
                
                // 只加载当前、上一张和下一张图片
                [currentIndex, prevIndex, nextIndex].forEach(index => {
                    const item = $('#galleryModalContent .carousel-item').eq(index);
                    const img = item.find('.carouselImg');
                    if (img.length && !img.attr('src')) {
                        loadImageNow(img);
                    }
                });
            }
            
            // 使用事件委托绑定缩略图点击事件
            $(document).on('click', '.gallery-item', function(e) {
                const slideTo = $(this).data('slide-to');
                if (typeof slideTo !== 'undefined') {
                    // 立即预加载相关图片
                    preloadAdjacentImages(slideTo);
                }
            });
            
            // 在slide开始时预加载下一张图片
            $('#lb-gallery3-t').on('slide.bs.carousel', function(e) {
                // 获取当前活动项的索引
                const activeIndex = $('#galleryModalContent .carousel-item.active').index();
                
                // 计算即将显示的项的索引
                let nextIndex;
                if (e.direction === 'left') {
                    nextIndex = activeIndex + 1;
                } else {
                    nextIndex = activeIndex - 1;
                }
                
                // 确保索引在有效范围内
                const totalItems = $('#galleryModalContent .carousel-item').length;
                if (nextIndex < 0) nextIndex = totalItems - 1;
                if (nextIndex >= totalItems) nextIndex = 0;
                
                // 预加载即将显示的项及其相邻项
                preloadAdjacentImages(nextIndex);
            });
            
            // 当模态框显示时，确保当前活动图片已加载
            $('#lb-gallery3-t').on('shown.bs.modal', function() {
                const activeItem = $('#galleryModalContent .carousel-item.active');
                if (activeItem.length) {
                    const img = activeItem.find('.carouselImg');
                    if (img.length && !img.attr('src')) {
                        loadImageNow(img);
                    }
                }
            });
        }
        
        // 将关键函数暴露到全局window.galleryInit对象
        window.galleryInit.initLazyLoad = initLazyLoad;
        window.galleryInit.initScrollPreload = initScrollPreload;
        window.galleryInit.initModalEvents = initModalEvents;
        window.galleryInit.setupImageLoadEvents = setupImageLoadEvents;
        window.galleryInit.loadImageNow = loadImageNow;
        
        // 使用try-catch处理localStorage可能的异常
        let gotoUrl;
        try {
            gotoUrl = "/api/getPublicPhotoesInfo?czcookie=" + localStorage.czcookie;
        } catch (e) {
            console.error('无法获取cookie:', e);
            gotoUrl = "/api/getPublicPhotoesInfo";
        }
        
        // 添加异步请求的错误处理
        $.ajax({
            type: "GET",
            url: gotoUrl,
            data: "",
            dataType: "JSON",
            async: true, // 异步请求，避免阻塞UI
            success: function (result) {
                const photoesNum = result.data.length;
                for (let i = 0; i < photoesNum; i++) {
                    // 保存图片信息到全局数组，用于按需加载
                    window.galleryPhotos = window.galleryPhotos || [];
                    window.galleryPhotos[i] = result.data[i];
                    
                    // 使用lazyload插件实现缩略图懒加载
                    // 添加data-original属性存储真实图片地址，src使用占位图
                    const placeholderImg = 'static/img/placeholder.png';
                    
                    // 修复缩略图背景虚化问题，添加额外的样式
                    $("#galleryContent").append(' <div class="col-lg-3 col-md-4 col-6">\n' +
                    ' <div href="#lb-gallery3-t" data-slide-to="' + i + '" data-toggle="modal" class="d-block mb-4 h-100 gallery-item">\n' +
                    ' <img class="img-fluid lazyload" data-original="' + result.data[i].thumbnailUrl + '"\n' +
                    ' src="' + placeholderImg + '" alt="Gallery image " style="border: none !important; background: transparent !important; position: relative; z-index: 1;"\n' +
                    ' onError="this.src=\'static/img/placeholder.png\'"><\/div>\n' +
                    ' <\/div>');
                    
                    // 只创建模态框结构，不预先加载大图
                    if (i == 0) {
                        $("#galleryModalContent").append('<div class="carousel-item active text-center">' +
                        '<div class="loader"></div>' +
                        '<img data-src="' + result.data[i].idName + '" alt="" class="carouselImg" style="display:none">' +
                        '<\/div>');
                    } else {
                        $("#galleryModalContent").append('<div class="carousel-item text-center">' +
                        '<div class="loader"></div>' +
                        '<img data-src="' + result.data[i].idName + '" alt="" class="carouselImg" style="display:none">' +
                        '<\/div>');
                    }
                }
                
                // 添加CSS覆盖原来的hover效果，解决背景虚化问题
                const style = document.createElement('style');
                style.textContent = `
                    .mbr-gallery .mbr-gallery-item > div:hover::before {
                        display: none;
                    }
                    .mbr-gallery .mbr-gallery-item > div {
                        background: transparent !important;
                    }
                    .mbr-gallery .mbr-gallery-item img {
                        opacity: 1 !important;
                    }
                `;
                document.head.appendChild(style);
                
                // 初始化lazyload插件，实现缩略图懒加载
                initLazyLoad();
                
                // 初始化滚动事件，用于预加载视口附近的缩略图
                initScrollPreload();
                
                // 初始化图片加载事件
                setupImageLoadEvents();
                
                // 初始化模态框事件，用于按需加载大图
                initModalEvents();
            },
            error: function(xhr, status, error) {
                console.error('图片加载失败:', error);
                $("#galleryContent").html('<div class="alert alert-danger text-center w-100">无法加载图片，请稍后重试<\/div>');
            }
        });
        
        // 保持原有的图片尺寸设置
        const height = screen.height * 0.7;
        $(document).on('load', '.carouselImg', function() {
            $(this).css({
                'height': height,
                'width': 'auto'
            });
        });
    });
});