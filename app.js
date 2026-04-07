document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('product-grid');

    async function loadProducts() {
        try {
            // data/products.json 파일에서 데이터 읽기
            const response = await fetch('data/products.json');
            if (!response.ok) throw new Error('데이터를 불러오는 중 오류가 발생했습니다.');
            
            const products = await response.json();
            
            if (products.length === 0) {
                grid.innerHTML = '<div class="loading-state">수집된 상품이 아직 없습니다.</div>';
                return;
            }

            renderCards(products);
        } catch (error) {
            console.error(error);
            grid.innerHTML = `<div class="loading-state">데이터 로드 실패: ${error.message}</div>`;
        }
    }

    function renderCards(products) {
        grid.innerHTML = '';
        
        products.forEach(item => {
            const card = document.createElement('a');
            card.className = 'product-card';
            card.href = item.partnersUrl;
            card.target = '_blank';
            card.rel = 'noopener noreferrer';

            card.innerHTML = `
                <div class="image-container">
                    <img src="${item.image || 'https://via.placeholder.com/300?text=No+Image'}" alt="${item.title}" onerror="this.src='https://via.placeholder.com/300?text=No+Image'">
                </div>
                <div class="info">
                    <div class="category">${item.category || '기타'}</div>
                    <div class="title">${item.title}</div>
                    <div class="price">${item.price || ''}</div>
                </div>
            `;

            grid.appendChild(card);
        });
    }

    loadProducts();
});
