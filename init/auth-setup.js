const readline = require('readline');
const crypto = require('crypto');
const fs = require('fs');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// 🗝️ 보안 경고: 하드코딩된 키는 로컬 개발용입니다. 실운영환경에서는 GitHub Secrets 등을 사용하세요.
const DEFAULT_KEY = 'antigravity_secret_key_32chars!!'; 

console.log("🔐 Antigravity Local Security Setup 시작...");
console.log("-----------------------------------------");

rl.question('쿠팡 파트너스 ID: ', (id) => {
    rl.question('쿠팡 파트너스 PW: ', (pw) => {
        rl.question(`암호화 키 (Enter 시 기본값 사용): `, (userKey) => {
            const encryptionKey = userKey || DEFAULT_KEY;
            
            if (encryptionKey.length < 32) {
                console.error("❌ 오류: 암호화 키는 최소 32자여야 합니다.");
                rl.close();
                return;
            }

            const encrypt = (text) => {
                const iv = crypto.randomBytes(16);
                const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(encryptionKey), iv);
                let encrypted = cipher.update(text);
                encrypted = Buffer.concat([encrypted, cipher.final()]);
                return iv.toString('hex') + ':' + encrypted.toString('hex');
            };

            const envContent = [
                `# Coupang Partners Credentials (Encrypted)`,
                `COUPANG_ID="${encrypt(id)}"`,
                `COUPANG_PW="${encrypt(pw)}"`,
                ``,
                `# Security Configuration`,
                `ENCRYPTION_KEY="${encryptionKey}"`,
                `NODE_ENV="development"`,
                ``,
                `# Note: Do NOT commit this file to Git.`,
                `# This file is ignored by .gitignore.`
            ].join('\n');

            try {
                fs.writeFileSync('.env', envContent);
                console.log("\n-----------------------------------------");
                console.log('✅ .env 파일이 성공적으로 생성되었습니다.');
                console.log('🛡️ ID와 비밀번호가 암호화되어 보호받고 있습니다.');
            } catch (err) {
                console.error('❌ .env 파일 생성 중 오류 발생:', err.message);
            }
            
            rl.close();
        });
    });
});