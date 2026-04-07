const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const PRODUCTS_FILE = path.join(__dirname, '../data/products.json');

// 1. Supabase 클라이언트 초기화
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("❌ 오류: .env 파일에 SUPABASE_URL 또는 SUPABASE_SERVICE_ROLE_KEY가 없습니다.");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function syncToSupabase() {
    console.log("🔄 Supabase DB 동기화 시작...");

    // 2. JSON 데이터 읽기
    if (!fs.existsSync(PRODUCTS_FILE)) {
        console.error("❌ 오류: data/products.json 파일이 존재하지 않습니다.");
        return;
    }

    try {
        const rawBody = fs.readFileSync(PRODUCTS_FILE, 'utf-8');
        const products = JSON.parse(rawBody);

        if (!Array.isArray(products) || products.length === 0) {
            console.log("⚠️ 동기화할 데이터가 없습니다.");
            return;
        }

        console.log(`📋 총 ${products.length}개의 데이터를 등록 시도합니다...`);

        // 3. 데이터 매핑 (DB 컬럼 구조에 맞게 변환)
        const formatData = products.map(item => ({
            category: item.category,
            title: item.title,
            image: item.image,
            price: item.price,
            partners_url: item.partnersUrl, // 컬럼명 보정 (partnersUrl -> partners_url)
            collected_at: new Date(item.collectedAt).toISOString() // 날짜 형식 표준화
        }));

        // 4. Supabase Insert (일괄 등록)
        // 사용자의 요청대로 '무조건 신규 등록'이므로 upsert가 아닌 insert 사용
        const { data, error } = await supabase
            .from('insert_products')
            .insert(formatData);

        if (error) {
            throw error;
        }

        console.log(`✅ [동기화 성공] DB에 ${formatData.length}개의 신규 상품이 등록되었습니다.`);
    } catch (err) {
        console.error("❌ 동기화 실패:", err.message);
    }
}

syncToSupabase();
