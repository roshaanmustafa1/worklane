# TrueTeams staging plan (22 December 2026)

Abhi kuch deploy nahi hua aur kuch khareeda nahi gaya.

## Faisla

Vercel wala raasta (owner, 22 December 2026).

```
Browser -> Vercel (web)  --/api/*-->  Render (API, hamesha chalne wala 1 instance)  ->  Neon (PostgreSQL)
```

Browser sirf Vercel ke address se baat karta hai, aur Vercel `/api/*` ko API tak pohanchata hai. Is liye login cookie kaam karti hai aur **staging ke liye domain zaroori nahi**.

API Vercel par nahi rakhi, kyunke email queue aur rate limits memory mein hain aur inhein hamesha chalne wala ek process chahiye.

## Repo mein tayyar

- `apps/web/next.config.ts`: `API_PROXY_URL` set ho to `/api/*` aage bhejta hai.
- `render.yaml`: API service ki settings.
- Local test (memory mode, bina browser): proxy ke zariye sign up, session, workspace aur project banana chala; ghair origin se write 403 hua.

Neon, Vercel aur Render par abhi kuch test nahi hua.

## Aap ko kya dena hoga

1. Vercel, Render aur Neon accounts.
2. Email bhejne ke liye SMTP (host, user, password).
3. Passwords aur secrets dashboard mein aap khud daalein. Chat ya Git mein na likhein.

## Kharcha

- Render: paid instance chahiye, kyunke free service SMTP ports (465, 587) par email nahi bhej sakti. [Render changelog](https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports). Sab se sasta plan qareeban 7 dollar mahana bataya gaya hai; khud confirm karein.
- Vercel: mere ilm ke mutabiq Hobby plan commercial istemal ke liye nahi. Terms check karein.
- Neon: staging ke liye free plan se shuru ho sakta hai.

## Qadam

1. **Neon:** project banana (Singapore). `infrastructure/database/sql` ke roles aur setup scripts chalana, phir `DIRECT_URL` (owner role) ke saath `prisma migrate deploy`. Seed data nahi.
2. **Vercel:** repo import, root directory `apps/web`. Is se web ka address milta hai.
3. **Render:** `render.yaml` se service banana aur neeche wali values dena.
4. **Vercel env** set karke dobara deploy.
5. **Check** aur phir **backup/restore** ki aazmaish.

## Settings

| Kahan  | Setting                    | Value                      |
| ------ | -------------------------- | -------------------------- |
| Render | `API_URL`, `APP_URL`       | dono **Vercel** ka address |
| Render | `DATABASE_URL`             | Neon, `trueteams_app` role  |
| Render | `SMTP_*`, `MAIL_FROM`      | mail service se            |
| Vercel | `NEXT_PUBLIC_API_BASE_URL` | Vercel ka apna address     |
| Vercel | `API_PROXY_URL`            | Render ka address          |

`AUTH_SECRET` Render khud banata hai.

## Staging par check

- Sign up, email verify, sign in, sign out.
- Invite email aur link se join karna, Viewer samait.
- Password reset email.
- API restart ke baad sign in barqarar rahe.
- Do users ke darmiyan chat; doosri workspace ka data nazar na aaye.
- Cookie Secure aur HttpOnly ho.
- Mobile par khol kar dekhna.

## Khatre aur andekhi cheezein

- **Neon roles:** scripts superuser wale PostgreSQL ke liye likhe gaye thay. Neon par kuch lines badalni par sakti hain. Roles SQL se banayein; API aisa role qabool nahi karti jo RLS bypass kare.
- **Rate limits:** `API_TRUST_PROXY=2` andaza hai. Ghalat ho to sab users ek hi IP ginay ja sakte hain. Staging par check karna hai.
- URL public hoga aur sign up khula hai.
- `/health` database check nahi karta.
