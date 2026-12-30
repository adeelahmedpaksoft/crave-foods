# Crave: website, admin panel, backend aur Android app

| Folder | Kya hai |
|---|---|
| `server` | Backend: Node, Express, MongoDB |
| `client` | Website, admin panel (`/admin`) aur Android app: React |
| `render.yaml` | Render ki tayyar setting (backend aur website dono) |
| `.github/workflows/build-apk.yml` | GitHub par APK banane ki setting |

## Free publish karna

**Zaroori:** Vercel ka free (Hobby) plan sirf ghair-karobari istemal ke liye hai. Restaurant ki website ke liye Vercel ka paid plan chahiye. Is liye neeche website bhi Render par rakhi hai, jo free hai.

### 1. GitHub
1. github.com par naya repository banayen, naam `crave`. **Public** rakhen, warna customer APK download nahi kar sakenge. Code mein koi password nahi hai.
2. Computer par is folder mein terminal khol kar chalayen (apna link lagayen):
   ```
   git init -b main
   git add .
   git commit -m "Crave website"
   git remote add origin https://github.com/YOUR-NAME/crave.git
   git push -u origin main
   ```

### 2. MongoDB Atlas (database)
1. cloud.mongodb.com par account aur **Free** cluster banayen.
2. **Database Access**: user aur password banayen. Password mein sirf huroof aur number rakhen.
3. **Network Access**: `0.0.0.0/0` add karen. Is se database har IP se khul sakta hai, is liye password lamba rakhen.
4. **Connect > Drivers** se connection string copy karen, password likhen, aur `.net/` ke baad `crave` lagayen:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/crave`

### 3. Render (backend aur website)
1. render.com par GitHub se login karen, **New > Blueprint**, phir `crave` repository chunen.
2. Yeh values likhen:

| Naam | Kya likhna hai |
|---|---|
| `MONGODB_URI` | Atlas wali string |
| `ADMIN_EMAIL` | Admin login ka email |
| `ADMIN_PASSWORD` | Admin ka mazboot password (8+ huroof) |
| `CLIENT_URL` | Website ka address, jaise `https://crave-website.onrender.com` |
| `VITE_API_URL` | Backend ka address, jaise `https://crave-api.onrender.com` |

3. Ban jane ke baad dono services ke asli address dekhen. Agar Render ne naam ke aakhir mein kuch aur lagaya ho, to `CLIENT_URL` aur `VITE_API_URL` theek karen aur dono ko **Manual Deploy** karen.
4. Check: `BACKEND-ADDRESS/api/health` par `{"ok":true}` aana chahiye.
5. Admin panel: `WEBSITE-ADDRESS/admin`

**Vercel lena ho (paid plan):** repository import karen, Root Directory `client`, aur `VITE_API_URL` mein backend ka address. Phir Render par `CLIENT_URL` mein Vercel ka address likhen.

### 4. Android APK
1. GitHub repository > **Actions > Build Android APK > Run workflow**. Backend ka address likhen.
2. Mukammal hone par repository ke **Releases** mein `crave.apk` milegi.
3. Hamesha naye version ka link: `https://github.com/YOUR-NAME/crave/releases/latest/download/crave.apk`. Isay admin panel > Website > Social links > "Android app (APK) link" mein lagayen.

**Pehli APK logon ko dene se pehle signing key banayen**, warna naya version purane par install nahi hoga:
```
keytool -genkeypair -v -keystore crave.jks -alias crave -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 crave.jks
```
GitHub > Settings > Secrets and variables > Actions mein do secrets banayen: `KEYSTORE_BASE64` (upar ka natija) aur `KEYSTORE_PASSWORD`. `crave.jks` aur password sambhal kar rakhen, GitHub par na dalen.

## Free plan ki hadein
- Render ka free backend 15 minute khali rahe to so jata hai aur jagne mein taqreeban aik minute leta hai. Menu phir bhi foran dikhta hai aur WhatsApp order chalta hai.
- Admin panel khula rahe to backend jagta rehta hai, aur naye order par awaz aati hai.
- Atlas ke free plan mein 512 MB jagah hai aur automatic backup nahi.

## Admin password bhool jayen
`server/.env` mein Atlas ki string, `ADMIN_EMAIL` aur naya `ADMIN_PASSWORD` likh kar `cd server && npm ci && npm run reset-admin` chalayen.

## Apne computer par chalana
Node 22 chahiye. Aik terminal mein:
```
cd server
npm ci
cp .env.example .env
npm run dev
```
`.env` bharna na bhoolen. Doosre terminal mein `cd client && npm ci && npm run dev`, phir http://localhost:5173 kholen.
