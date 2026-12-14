# SecureAuth Web — C++ / Crow / PostgreSQL

Bu repository GitHub'ga yuklash va Render kabi Docker hostingda ishga tushirish uchun tayyorlangan loyiha tuzilmasidir. Frontend HTML/CSS/JS, backend esa C++20 va Crow. PostgreSQL ma'lumotlar bazasi. `legacy/` ichidagi asl konsol C++ fayllari foydalanuvchi yuborgan ZIP'dan o'zgarishsiz saqlandi.

## Deploy (Render)
1. Butun repository'ni GitHub'ga yuklang.
2. Render'da **New + → Blueprint** ni tanlab, GitHub repository'ni ulang.
3. `render.yaml` dagi resurslarni tekshiring va deploy qiling. Blueprint PostgreSQL database va Docker web service yaratadi.
4. Deploy tugagach, Render bergan `https://...onrender.com` manzilini oching. GitHub Pages emas, aynan shu manzil web-ilova bo'ladi.

`render.yaml` dagi `basic-256mb` va `starter` pullik resurslar bo'lishi mumkin. Deploydan oldin Render dashboard'da mavjud tarif va narxni tekshiring. Bepul tarifda ishlatmoqchi bo'lsangiz, mos keladigan hosting/database tanlab, `DATABASE_URL` ni environment variable sifatida qo'lda kiriting.

## Database
`sql/schema.sql` ni Render PostgreSQL database'ida bir marta ishga tushiring. Render dashboard'dan database'ning **Internal Database URL** qiymatini web service'dagi `DATABASE_URL` environment variable'iga qo'ying (Blueprint avtomatik bog'lashi kerak).

## API
- `GET /api/health`
- `POST /api/register` JSON: `username`, `password`, `secret_code`
- `POST /api/login` JSON: `username`, `password`
- `POST /api/password/reset` JSON: `username`, `secret_code`, `new_password`

## Muhim cheklovlar
- Hozirgi login endpoint tekshiruvni bajaradi, lekin hali session/JWT token bermaydi. Shuning uchun bu demo auth oqimi; haqiqiy himoyalangan foydalanuvchi kabineti uchun keyingi bosqichda token/session, rate limiting, email orqali parol tiklash, audit log va xavfsizlik tekshiruvlari qo'shilishi kerak.
- Parol va maxfiy kod `pgcrypto` bcrypt (`crypt`) orqali hash qilinadi; SQL parametrlar bilan bajariladi.
- `legacy/` asl konsol loyihasi sifatida saqlanadi, yangi web API esa uning register/login/reset funksiyalarini qayta amalga oshiradi. Eski `users.txt` ichida ochiq parollar bo'lishi mumkin: uni production'da ishlatmang va GitHub'ga haqiqiy foydalanuvchi ma'lumotlari bilan yuklamang.
- Ushbu paketning source/config файllari tayyorlandi, ammo bu muhitda Docker/Render deploy yoki production build sinovi o'tkazilmagan. Deploydan oldin build loglarini tekshiring.
