let clickCount = 0;
let counters = [];
let currentBgColor = 'rgba(255, 107, 107, 0.6)';

const imageInput = document.getElementById('imageInput');
const uploadedImage = document.getElementById('uploadedImage');
const imageContainer = document.querySelector('.image-container');
const totalCountElement = document.getElementById('totalCount');

imageInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            uploadedImage.src = e.target.result;
            uploadedImage.style.display = 'block';
            resetCounter();
        };
        reader.readAsDataURL(file);
    }
});

uploadedImage.addEventListener('click', function(e) {
    e.preventDefault();
    
    const rect = uploadedImage.getBoundingClientRect();
    const containerRect = imageContainer.getBoundingClientRect();
    const x = e.clientX - containerRect.left;
    const y = e.clientY - containerRect.top;
    
    clickCount++;
    
    const counter = document.createElement('div');
    counter.className = 'counter-badge';
    counter.textContent = clickCount;
    counter.style.left = x + 'px';
    counter.style.top = y + 'px';
    counter.style.background = `linear-gradient(135deg, ${currentBgColor}, ${currentBgColor})`;
    
    counter.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        removeCounter(counter, parseInt(counter.textContent));
    });
    
    imageContainer.appendChild(counter);
    counters.push({ element: counter, number: clickCount });
    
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
    event.target.classList.add('active');
}


document.addEventListener('DOMContentLoaded', function() {
    const placeholder = document.createElement('div');
    placeholder.className = 'placeholder';
    placeholder.textContent = '请选择一张图片开始计数';
    imageContainer.appendChild(placeholder);
    
    uploadedImage.addEventListener('load', function() {
        const placeholder = document.querySelector('.placeholder');
        if (placeholder) {
            placeholder.remove();
        }
    });
});