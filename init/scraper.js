const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

chromium.use(stealth);

const AUTH_FILE = path.join(__dirname, '../auth.json');
const DATA_DIR = path.join(__dirname, '../data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');

let baselineProducts = []; 
let sessionItems = [];     
let totalCollected = 0;    
const TARGET_MAX = 20;

function decrypt(text) {
    try {
        const [ivHex, encryptedHex] = text.split(':');
        const iv = Buffer.from(ivHex, 'hex');
        const encrypted = Buffer.from(encryptedHex, 'hex');
        const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(process.env.ENCRYPTION_KEY), iv);
        let decrypted = decipher.update(encrypted);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        return decrypted.toString();
    } catch (e) { return null; }
}

function saveIncremental(item) {
    const isDuplicate = baselineProducts.some(d => d.partnersUrl === item.partnersUrl) || 
                       sessionItems.some(d => d.partnersUrl === item.partnersUrl);
    if (!isDuplicate) {
        sessionItems.push(item);
        totalCollected = sessionItems.length;
        fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(sessionItems, null, 2), 'utf-8');
        return true;
    }
    return false;
}

async function startAntigravity() {
    console.log("🚀 Antigravity v8.3 가동 (정밀 상품명 추출 전문가)");

    const { CATEGORIES } = require('./categories');
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

    if (fs.existsSync(PRODUCTS_FILE)) {
        try {
            const content = fs.readFileSync(PRODUCTS_FILE, 'utf-8');
            baselineProducts = content ? JSON.parse(content) : [];
        } catch (e) {}
    }
    
    sessionItems = [];
    totalCollected = 0;

    const isCI = process.env.CI === 'true';
    console.log(isCI ? "🌐 CI 환경에서 실행 중 (Headless 모드 활성화)" : "💻 로컬 환경에서 실행 중");

    const browserUsage = { 
        headless: isCI || false, 
        slowMo: isCI ? 0 : 600 
    };
    const browser = await chromium.launch(browserUsage);
    const context = await browser.newContext({ storageState: fs.existsSync(AUTH_FILE) ? AUTH_FILE : undefined });
    const page = await context.newPage();

    try {
        const searchUrl = 'https://partners.coupang.com/#/home/product/search';
        await page.goto(searchUrl, { waitUntil: 'networkidle' });

        for (const [key, cat] of Object.entries(CATEGORIES)) {
            if (totalCollected >= TARGET_MAX) break;

            const targetKeyword = cat.Spring[Math.floor(Math.random() * cat.Spring.length)];
            console.log(`\n🔎 [${cat.label}] '${targetKeyword}' 탐색...`);

            let categoryFailCount = 0;
            for (let i = 0; i < 30; i++) {
                if (totalCollected >= TARGET_MAX || categoryFailCount > 8) break;

                try {
                    let targetFrame = page.frames().find(f => f.url().includes('link/v2/search'));
                    
                    if (!targetFrame || (i > 0 && i % 4 === 0)) {
                        await page.goto(searchUrl, { waitUntil: 'networkidle' });
                        const searchInput = page.getByRole('textbox', { name: '찾고 싶은 상품을 검색해보세요!' });
                        await searchInput.waitFor({ state: 'visible', timeout: 10000 });
                        await searchInput.fill(targetKeyword);
                        await page.keyboard.press('Enter');
                        await page.waitForTimeout(6000);
                        targetFrame = page.frames().find(f => f.url().includes('link/v2/search'));
                    }

                    const currentContext = targetFrame || page;
                    await currentContext.waitForSelector('.product-item', { timeout: 15000 });

                    const freshButtons = await currentContext.$$('button.btn-generate-link');
                    const currentBtn = freshButtons[i % freshButtons.length];
                    if (!currentBtn) continue;

                    // 🎯 상품정보를 클릭 전 미리 확보 (이미지, 제목, 가격)
                    const productInfo = await currentBtn.evaluate(btn => {
                        const root = btn.closest('.product-item') || btn.parentElement.parentElement.parentElement;
                        const img = root.querySelector('img');
                        
                        // 🔍 모든 텍스트 요소를 뒤져서 제목 후보를 찾음
                        const possibleTitles = Array.from(root.querySelectorAll('div, span, dd, h5, p'))
                            .map(el => (el.innerText || '').trim())
                            .filter(txt => txt.length > 5 && !txt.includes('http') && !txt.includes('원'));
                        
                        let title = possibleTitles[0] || img?.alt || '쿠팡 추천 상품';
                        if (title.length < 5 && img?.alt) title = img.alt;

                        const priceEl = root.querySelector('.product-price, .price, .price-label');
                        
                        return {
                            title: title.trim(),
                            image: img?.src || '',
                            price: priceEl?.innerText || ''
                        };
                    });


                    if (!productInfo.image || productInfo.image.includes('placeholder')) {
                        console.log(`⏩ [이미지없음] 건너뜁니다: ${productInfo.title.substring(0, 10)}`);
                        continue;
                    }

                    console.log(`🖱️ '${productInfo.title.substring(0, 12)}...' 링크 생성...`);
                    await currentBtn.evaluate(btn => btn.click());
                    
                    let partnersUrl = null;
                    for (let waitCycle = 0; waitCycle < 5; waitCycle++) {
                        await page.waitForTimeout(3000);
                        
                        partnersUrl = await page.evaluate(() => {
                            const allElements = Array.from(document.querySelectorAll('*'));
                            const linkRegex = /https:\/\/link\.coupang\.com\/a\/[a-zA-Z0-9]+/g;
                            for (const el of allElements) {
                                const val = el.tagName === 'INPUT' ? el.value : (el.childNodes.length === 1 && el.childNodes[0].nodeType === 3 ? el.innerText : '');
                                const match = val?.match(linkRegex);
                                if (match) return match[0];
                            }
                            return null;
                        });

                        if (partnersUrl) break;

                        const isAuth = await page.evaluate(() => document.body.innerText.includes('인증') || document.body.innerText.includes('비밀번호'));
                        if (isAuth && waitCycle === 1) {
                            console.log("🛡️ [보안인증] 수행 중...");
                            const pw = decrypt(process.env.COUPANG_PW);
                            const pwInput = await page.$('input[type="password"]');
                            if (pwInput) {
                                await pwInput.fill(pw);
                                await page.click('button:has-text("확인"), .ant-btn-primary');
                                await page.waitForTimeout(4000);
                            }
                        }
                    }

                    if (partnersUrl && partnersUrl.includes('link.coupang.com')) {
                        if (saveIncremental({
                            category: cat.label,
                            title: productInfo.title,
                            image: productInfo.image,
                            price: productInfo.price.trim(),
                            partnersUrl: partnersUrl,
                            collectedAt: new Date().toLocaleString()
                        })) {
                            console.log(`💰 [성공] ${totalCollected}/20 - ${productInfo.title.substring(0, 12)}`);
                            categoryFailCount = 0;
                        } else {
                            console.log(`⏩ [중복건너뛰기] ${productInfo.title.substring(0, 12)}`);
                        }
                    } else {
                        console.log(`⚠️ URL 추출 실패 (시도 ${i + 1}/30)`);
                        categoryFailCount++;
                    }

                    const closeBtn = await page.$('button.ant-modal-close, .close-button');
                    if (closeBtn) await closeBtn.click();
                    else await page.keyboard.press('Escape');
                    await page.waitForTimeout(2000);

                } catch (err) {
                    categoryFailCount++;
                    await page.keyboard.press('Escape');
                }
            }
        }
        console.log(`\n🏆 작업 완료: ${totalCollected}개 상품 수집 완료.`);
    } finally {
        await browser.close();
    }
}

startAntigravity();
