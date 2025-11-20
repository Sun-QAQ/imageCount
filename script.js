let clickCount = 0;
let counters = [];
let currentBgColor = 'rgba(255, 107, 107, 0.6)';
let currentFontSize = 11;
let currentCircleSize = 10;
let imageScale = 1;
let isDragging = false;
let hasJustDragged = false;
let dragStartX = 0;
let dragStartY = 0;
let imageTranslateX = 0;
let imageTranslateY = 0;

const imageInput = document.getElementById('imageInput');
const uploadedImage = document.getElementById('uploadedImage');
const imageContainer = document.querySelector('.image-container');
const totalCountElement = document.getElementById('totalCount');

imageInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        // 检查文件类型
        const fileType = file.type.toLowerCase();
        const fileName = file.name.toLowerCase();
        
        // 检查是否为TIF格式
        if (fileType === 'image/tiff' || fileType === 'image/tif' || fileName.endsWith('.tif') || fileName.endsWith('.tiff')) {
            // 处理TIF格式转换
            convertTiffToPng(file);
            return;
        }
        
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = function(e) {
                uploadedImage.src = e.target.result;
                uploadedImage.style.display = 'block';
                resetCounter();
                hideTiffWarning();
                // 重置图片变换
                imageScale = 1;
                imageTranslateX = 0;
                imageTranslateY = 0;
                updateImageTransform();
            };
            reader.readAsDataURL(file);
        }
    }
});

function convertTiffToPng(file) {
    showConvertingMessage();
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            console.log('开始转换TIF文件:', file.name);
            console.log('文件大小:', file.size, 'bytes');
            
            const tiffData = new Uint8Array(e.target.result);
            console.log('TIF数据长度:', tiffData.length);
            
            // 检查UTIF是否可用
            if (typeof UTIF === 'undefined') {
                console.error('UTIF库未加载');
                showTiffError('UTIF库未加载，请刷新页面重试');
                hideConvertingMessage();
                return;
            }
            
            // 解码TIF文件
            const ifds = UTIF.decode(tiffData);
            console.log('TIF IFDs:', ifds);
            
            if (!ifds || ifds.length === 0) {
                console.error('无法解码TIF文件');
                showTiffError('TIF文件格式不支持或已损坏');
                hideConvertingMessage();
                return;
            }
            
            UTIF.decodeImage(tiffData, ifds[0]);
            
            // 获取图像数据
            const ifd = ifds[0];
            console.log('TIF信息:', {
                width: ifd.width,
                height: ifd.height,
                bitsPerSample: ifd.bitsPerSample,
                samplesPerPixel: ifd.samplesPerPixel,
                compression: ifd.compression
            });
            
            if (!ifd.width || !ifd.height) {
                console.error('TIF文件缺少尺寸信息');
                showTiffError('TIF文件缺少尺寸信息');
                hideConvertingMessage();
                return;
            }
            
            const rgba = UTIF.toRGBA8(ifd);
            console.log('RGBA数据长度:', rgba.length);
            
            if (!rgba || rgba.length === 0) {
                console.error('无法提取图像数据');
                showTiffError('无法提取TIF图像数据');
                hideConvertingMessage();
                return;
            }
            
            // 创建canvas
            const canvas = document.createElement('canvas');
            canvas.width = ifd.width;
            canvas.height = ifd.height;
            const ctx = canvas.getContext('2d');
            
            // 创建ImageData并绘制到canvas
            const imageData = ctx.createImageData(ifd.width, ifd.height);
            imageData.data.set(rgba);
            ctx.putImageData(imageData, 0, 0);
            
            // 转换为PNG格式的DataURL
            const pngDataUrl = canvas.toDataURL('image/png');
            console.log('PNG转换成功');
            
            // 显示转换后的图片
            uploadedImage.src = pngDataUrl;
            uploadedImage.style.display = 'block';
            resetCounter();
            hideTiffWarning();
            hideConvertingMessage();
            // 重置图片变换
            imageScale = 1;
            imageTranslateX = 0;
            imageTranslateY = 0;
            updateImageTransform();
            
        } catch (error) {
            console.error('TIF转换失败:', error);
            showTiffError('转换失败: ' + error.message);
            hideConvertingMessage();
        }
    };
    
    reader.onerror = function() {
        console.error('文件读取失败');
        showTiffError('文件读取失败');
        hideConvertingMessage();
    };
    
    reader.readAsArrayBuffer(file);
}

function showConvertingMessage() {
    hideConvertingMessage();
    hideTiffWarning();
    
    const message = document.createElement('div');
    message.id = 'converting-message';
    message.style.cssText = `
        background: #d1ecf1;
        border: 1px solid #bee5eb;
        color: #0c5460;
        padding: 15px;
        border-radius: 8px;
        margin: 20px;
        text-align: center;
        font-size: 14px;
    `;
    message.innerHTML = `
        <strong>正在转换 TIF 格式...</strong><br>
        请稍候，这可能需要几秒钟时间。
    `;
    
    imageContainer.parentNode.insertBefore(message, imageContainer);
}

function hideConvertingMessage() {
    const message = document.getElementById('converting-message');
    if (message) {
        message.remove();
    }
}

function showTiffError(customMessage = null) {
    hideConvertingMessage();
    hideTiffWarning();
    
    const error = document.createElement('div');
    error.id = 'tiff-error';
    error.style.cssText = `
        background: #f8d7da;
        border: 1px solid #f5c6cb;
        color: #721c24;
        padding: 15px;
        border-radius: 8px;
        margin: 20px;
        text-align: center;
        font-size: 14px;
    `;
    
    const message = customMessage || '无法处理此 TIF 文件。请确保文件未损坏，或尝试转换为其他格式。';
    error.innerHTML = `
        <strong>转换失败：</strong>${message}<br>
        <small>请按F12查看控制台获取详细错误信息。</small>
    `;
    
    imageContainer.parentNode.insertBefore(error, imageContainer);
    
    // 5秒后自动隐藏错误消息
    setTimeout(() => {
        hideTiffError();
    }, 8000);
}

function hideTiffError() {
    const error = document.getElementById('tiff-error');
    if (error) {
        error.remove();
    }
}

function showTiffWarning() {
    // 检查是否已存在警告
    let warning = document.getElementById('tiff-warning');
    if (!warning) {
        warning = document.createElement('div');
        warning.id = 'tiff-warning';
        warning.style.cssText = `
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            color: #856404;
            padding: 15px;
            border-radius: 8px;
            margin: 20px;
            text-align: center;
            font-size: 14px;
        `;
        warning.innerHTML = `
            <strong>提示：</strong>浏览器不支持直接显示 TIF/TIFF 格式的图片。<br>
            请将 TIF 文件转换为 JPG、PNG 或 WebP 格式后再上传。<br>
            <small>您可以使用图片编辑软件或在线转换工具进行转换。</small>
        `;
        
        // 在图片容器前插入警告
        imageContainer.parentNode.insertBefore(warning, imageContainer);
    }
    
    // 隐藏图片
    uploadedImage.style.display = 'none';
}

function hideTiffWarning() {
    const warning = document.getElementById('tiff-warning');
    if (warning) {
        warning.remove();
    }
}

// 鼠标滚轮缩放图片
uploadedImage.addEventListener('wheel', function(e) {
    e.preventDefault();
    
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.max(0.1, Math.min(5, imageScale * delta));
    
    if (newScale !== imageScale) {
        imageScale = newScale;
        updateImageTransform();
    }
});

// 鼠标按下开始拖动
uploadedImage.addEventListener('mousedown', function(e) {
    // 检查是否按住了Shift键或Ctrl键来拖动
    if (e.shiftKey || e.ctrlKey) {
        e.preventDefault();
        isDragging = true;
        dragStartX = e.clientX - imageTranslateX;
        dragStartY = e.clientY - imageTranslateY;
        uploadedImage.style.cursor = 'grabbing';
        
        // 防止文本选择
        document.body.style.userSelect = 'none';
    }
});

// 鼠标移动拖动图片
document.addEventListener('mousemove', function(e) {
    if (isDragging) {
        imageTranslateX = e.clientX - dragStartX;
        imageTranslateY = e.clientY - dragStartY;
        updateImageTransform();
    }
});

// 鼠标释放停止拖动
document.addEventListener('mouseup', function(e) {
    if (isDragging) {
        isDragging = false;
        hasJustDragged = true;
        uploadedImage.style.cursor = 'crosshair';
        document.body.style.userSelect = '';
        
        // 300ms后允许点击
        setTimeout(() => {
            hasJustDragged = false;
        }, 300);
    }
});

// 更新图片变换
function updateImageTransform() {
    uploadedImage.style.transform = `translate(${imageTranslateX}px, ${imageTranslateY}px) scale(${imageScale})`;
    
    // 更新所有计数器的位置，让它们固定在图片上
    counters.forEach(counter => {
        // 获取图片容器的位置
        const containerRect = imageContainer.getBoundingClientRect();
        
        // 获取图片变换后的实际位置和尺寸
        const imageRect = uploadedImage.getBoundingClientRect();
        
        // 计算计数器在图片上的相对位置（0-1之间）
        const relativeX = counter.relativeX;
        const relativeY = counter.relativeY;
        
        // 计算计数器在容器中的位置
        // containerRect.left是容器相对于视口的左边界
        // imageRect.left是图片相对于视口的左边界
        // 两者相减得到图片在容器中的偏移
        const imageOffsetX = imageRect.left - containerRect.left;
        const imageOffsetY = imageRect.top - containerRect.top;
        
        // 计算计数器的最终位置
        const counterX = imageOffsetX + relativeX * imageRect.width;
        const counterY = imageOffsetY + relativeY * imageRect.height;
        
        // 设置计数器位置
        counter.element.style.left = counterX + 'px';
        counter.element.style.top = counterY + 'px';
    });
}

// 点击图片添加计数器
uploadedImage.addEventListener('click', function(e) {
    // 如果正在拖动或刚刚拖动过，不添加计数器
    if (isDragging || hasJustDragged) return;
    
    e.preventDefault();
    
    const rect = uploadedImage.getBoundingClientRect();
    const containerRect = imageContainer.getBoundingClientRect();
    
    // 获取图片的实际显示尺寸
    const imageRect = uploadedImage.getBoundingClientRect();
    
    // 计算点击位置相对于图片的百分比位置（0-1之间）
    const relativeX = (e.clientX - imageRect.left) / imageRect.width;
    const relativeY = (e.clientY - imageRect.top) / imageRect.height;
    
    clickCount++;
    
    const counter = document.createElement('div');
    counter.className = 'counter-badge';
    counter.textContent = clickCount;
    
    // 设置初始位置
    counter.style.left = e.clientX - containerRect.left + 'px';
    counter.style.top = e.clientY - containerRect.top + 'px';
    counter.style.background = `linear-gradient(135deg, ${currentBgColor}, ${currentBgColor})`;
    counter.style.width = currentCircleSize + 'px';
    counter.style.height = currentCircleSize + 'px';
    counter.style.fontSize = currentFontSize + 'px';
    
    counter.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        removeCounter(counter, parseInt(counter.textContent));
    });
    
    imageContainer.appendChild(counter);
    counters.push({ 
        element: counter, 
        number: clickCount,
        relativeX: relativeX,
        relativeY: relativeY
    });
    
    updateTotalCount();
});

function removeCounter(counterElement, number) {
    counterElement.remove();
    
    // 直接删除指定数字的计数器
    counters = counters.filter(c => c.number !== number);
    
    // 按原来的数字大小排序
    counters.sort((a, b) => a.number - b.number);
    
    // 重新编号所有计数器
    for (let i = 0; i < counters.length; i++) {
        counters[i].element.textContent = i + 1;
        counters[i].number = i + 1;
    }
    
    clickCount = counters.length;
    updateTotalCount();
}

function resetCounter() {
    counters.forEach(c => c.element.remove());
    counters = [];
    clickCount = 0;
    imageScale = 1;
    imageTranslateX = 0;
    imageTranslateY = 0;
    updateImageTransform();
    updateTotalCount();
}

function updateTotalCount() {
    totalCountElement.textContent = counters.length;
}

function testColorChange(color) {
    currentBgColor = color;
    
    // 更新所有现有计数器的背景颜色
    counters.forEach(counter => {
        counter.element.style.background = `linear-gradient(135deg, ${color}, ${color})`;
    });
    
    // 更新选中状态
    document.querySelectorAll('.color-option').forEach(option => {
        option.classList.remove('active');
    });
    
    // 找到被点击的color-option并添加active类
    const clickedItem = event.currentTarget;
    const clickedOption = clickedItem.querySelector('.color-option');
    if (clickedOption) {
        clickedOption.classList.add('active');
    }
}

function changeSize(size) {
    currentFontSize = size;
    document.getElementById('sizeValue').textContent = size;
    
    // 更新所有现有计数器的字体大小
    counters.forEach(counter => {
        counter.element.style.fontSize = size + 'px';
    });
}

function changeCircleSize(size) {
    currentCircleSize = size;
    document.getElementById('circleValue').textContent = size;
    
    // 更新所有现有计数器的圆圈大小
    counters.forEach(counter => {
        counter.element.style.width = size + 'px';
        counter.element.style.height = size + 'px';
    });
}


document.addEventListener('DOMContentLoaded', function() {
    const placeholder = document.createElement('div');
    placeholder.className = 'placeholder';
    placeholder.textContent = '请选择一张图片开始计数';
    imageContainer.appendChild(placeholder);
    
    // 检查UTIF库是否加载
    if (typeof UTIF === 'undefined') {
        console.warn('UTIF库未加载，TIF转换功能将不可用');
        // 延迟再检查一次，可能库还在加载
        setTimeout(() => {
            if (typeof UTIF === 'undefined') {
                console.error('UTIF库加载失败，TIF转换功能不可用');
            }
        }, 2000);
    } else {
        console.log('UTIF库加载成功');
    }
    
    uploadedImage.addEventListener('load', function() {
        const placeholder = document.querySelector('.placeholder');
        if (placeholder) {
            placeholder.remove();
        }
    });
    
    // 监听窗口大小变化
    window.addEventListener('resize', function() {
        // 可以在这里添加响应式逻辑
        console.log('窗口大小已改变');
    });
});