RN VALİDEYN MOBİL v1 — iOS və Android üçün ilk işlək versiya

MƏQSƏD
Valideyn daimi şagird kodu və PIN ilə daxil olur və bunları görür:
- Son sınaq nəticəsi
- Orta nəticə
- Ümumi dərsə hazırlıq səviyyəsi
- Davamiyyət
- Ev tapşırığının icra faizi
- Lüğət, qrammatika və dərsdə fəallıq
- Son 10 sınaq
- Müəllim qeydi

QURAŞDIRMA
1. Supabase SQL Editor-də SUPABASE_PARENT_APP.sql faylını Run edin.
2. config.js faylında SUPABASE_URL və SUPABASE_ANON_KEY məlumatlarını yazın.
3. Bu qovluğu GitHub Pages, Netlify və ya başqa HTTPS hostinqdə yayımlayın.
4. Android: Chrome → Add to Home screen.
5. iPhone: Safari → Share → Add to Home Screen.

TƏHLÜKƏSİZLİK
- Valideyn PIN açıq mətn kimi saxlanmır; bcrypt hash ilə saxlanılır.
- Əsas cədvəllər anon istifadəçiyə birbaşa açıq deyil.
- Mobil tətbiq məlumatları yalnız rn_parent_dashboard RPC funksiyası vasitəsilə alır.

NÖVBƏTİ MƏRHƏLƏ
- Müəllim Windows proqramından hazırlıq faizi və qeydlərin daxil edilməsi
- Mövcud sınaq nəticələrinin avtomatik bu valideyn portalına ötürülməsi
- Push bildirişləri
- App Store və Play Store paketləri
