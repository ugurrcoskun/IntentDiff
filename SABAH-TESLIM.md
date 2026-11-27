# IntentDiff Studio · Sabah Teslimi

## Hazır olanlar

- Gerçek Solana Kit mesaj derleme ve çözümleme, resmi Stake SDK oluşturucusu, Codama önizlemesi ve alan bazlı mutasyon motoru.
- Beş canlı preset, **beş etkileşimli Studio görünümü** (*Signing Inspector, Mutation Lab, sRFC 41 Flow, Live Chain Inspector, IDL & PR Studio*), GitHub PR Markdown raporu ve aynı depodaki PR’lara rapor yazan CI iş akışı.
- **Canlı Zincir İşlem Denetçisi (`POST /api/inspect-tx` + CLI `--tx`):** Herhangi bir gerçek Devnet veya Mainnet işlem imzasını Solana RPC’den çekip wire baytlarını çözer. Gerçek finalize edilmiş Devnet Stake işleminde (`3gKCgRVBhiLhFJjJsDiFSpYE4sEdX1FZbqzdPHTcAG3p8GDYsWEzpq5WdZuWMF5nRGYWEbgbEvZRyLJZgf6KQGPW`) `IX #0` için Codama Clear Signing (`Deactivate`) üretip `IX #1`’de gerçek dünya **Legacy Clock Sysvar** düzenini canlı olarak `GUARDED_LAYOUT` ile yakaladığı doğrulandı.
- Yerel beş talimatlı sRFC 41 örneği. Normal akış tek niyete iniyor. Yerel approve ve transfer risk fixture’ları ayrı uyarılar üretiyor.
- **Canlı Vercel Yayını (Doğrulandı — 6/6 uç HTTP 200):** [https://intentdiff-studio.vercel.app](https://intentdiff-studio.vercel.app)
- **Canlı Solana Devnet Kontratı & İşlem Kanıtı:**
  - **Program ID:** [`A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7`](https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet)
  - **Deploy İşlemi:** [`47ZUpPcN…SjSY`](https://explorer.solana.com/tx/47ZUpPcNh8dtT56WBMJiH3j2f9ThePummJ1H8jXWCWwM5BRcjApHyL4vjRxTpndjcLipwhhmzxCTvSyb3758SjSY?cluster=devnet)
  - **Canlı `swap_exact_in` (`100 USDC → min 0.62 SOL`) İşlemi:** [`4tiJr5Fn…puT6`](https://explorer.solana.com/tx/4tiJr5FntvucyreUxjoNj718Fjiq5G9SsoJBeWj5iMBAHSKzWoZfHKcbm4XXqFRtwtjWA57DSNoYEtGEq7kJpuT6?cluster=devnet) — canlı Vercel `/api/inspect-tx` ve CLI `--tx` ile **`CLEAR_SIGNED`** doğrulandı!
- Kalan yalnızca 2 adım: boş GitHub reposuna `git push` (+ 4 demo PR) ve 2:45 ekran kaydı.

[Masaüstü](artifacts/screenshots/signing-inspector.png) · [Mobil](artifacts/screenshots/mobile-inspector.png) · [Kör nokta laboratuvarı](artifacts/screenshots/mutation-lab.png)

## Doğrulama kaydı

| Kontrol | Sonuç |
| --- | --- |
| `npm ci` | Temiz kaynak kopyasında 144 paket kuruldu. `npm audit` 0 güvenlik açığı bildirdi. |
| `npm run typecheck` | Core ve web başarılı, çıkış `0`. |
| `npm test` | 24 başarılı, 0 başarısız, 0 atlanan (canlı RPC wire decoder testleri dahil). |
| `cargo test` | Anchor `intentdiff_swap` programında 3/3 Rust birim testi geçti. |
| `npm run verify:signing` | Swap ve Stake başarılı, 5 mutasyon görünür, çıkış `0`. |
| `npm run build` | Core bildirimleri ve Next.js 15.5.29 production derlemesi başarılı, çıkış `0`. |
| CLI hata durumları | Beş preset matrisi ve eski Stake örneği `1`, bozuk JSON ve bilinmeyen argüman `2`. Markdown dosyası ve `GITHUB_STEP_SUMMARY` üretildi. |
| Production HTTP | `127.0.0.1:3000` üzerinde `/`, `/api/presets`, `/api/analyze` ve `/api/srfc41` HTTP `200`. Sunucu testin sonunda durduruldu. |
| API doğrulaması | Swap ve Stake özel template’leri geçti. Geçersiz gövde `400`, büyük gövde `413`. Normal akış `SAFE_COLLAPSE`, approve ve transfer fixture’ları `RISK_DETECTED`. |
| Tarayıcı | 1440 px ve 390 px. Beş preset, mutasyon uyarısı, akış riski, özel IDL doğrulaması ve Markdown kopyalama çalıştı. Mobilde dört görünüm sayfa genişliğine sığdı. |
| Demo PR yamaları | Geçici kopyada dört yama ayrı ayrı uygulandı. Gate çıkışları `0`, `1`, `1`, `1`. |
| Canlı Vercel | `https://intentdiff-studio.vercel.app` üzerinde `/`, `/api/presets`, `/api/analyze`, `/api/srfc41`, `/api/inspect-tx` (canlı Swap `CLEAR_SIGNED` + canlı Stake `GUARDED_WARNING`) tamamı geçti. |
| Canlı Devnet | `A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7` deploy edildi ve `solana program show` + canlı `swap_exact_in` işlemi (`4tiJr5…puT6`) ile doğrulandı. |

## Yayın sırası

### 1. GitHub

İlk yayında boş ve herkese açık bir GitHub reposu oluştur. `OWNER/REPO` yerine adresini yaz ve aşağıdaki bloğu proje kökünde çalıştır. Dosya listesi ürün kaynaklarını ve teslim belgelerini seçer.

```bash
git add .gitignore .nvmrc .github action.yml apps artifacts fixtures packages programs scripts LICENSE README.md SABAH-TESLIM.md package.json package-lock.json tsconfig.base.json &&
git commit -m "Build IntentDiff Studio signing verification" &&
git remote add origin git@github.com:OWNER/REPO.git &&
git push -u origin main
```

Yerel `main` ilk yayından sonra hazırsa sonraki güncellemeler için `git push` yeterli. GitHub CLI ile giriş yaptıktan sonra dört demo PR’ı açmak için `./scripts/create-demo-prs.sh --publish` komutunu çalıştır. `--dry-run` dört değişikliği yerelde gösterir.

### 2. Vercel

GitHub reposunu Vercel’e içe aktar. Next.js projesinin **Root Directory** değerini `apps/web` seç ve **Include source files outside of the Root Directory** açık kalsın. Böylece npm workspace, ortak paket ve fixture dosyaları da dağıtıma girer. Proje kökünde bir kez `vercel link --repo` çalıştır ve web projesini seç. Canlı yayını aynı dizinden başlat. [Vercel monorepo kurulumu](https://vercel.com/docs/monorepos)

```bash
vercel --prod
```

Canlı URL’de ana sayfa ve `/api/presets` açıldıktan sonra README ve teslim formuna canlı URL ile GitHub adresini ekle.

### 3. Devnet

Bu makineye Rust `1.100.0` ve Solana CLI `4.4.1` (`cargo-build-sbf`) kuruldu ve yerel Devnet cüzdanı oluşturuldu:

- **Devnet Cüzdanı:** `3WVkLEKmsNgzXJu5z2i7NVD7FZ42CMCX3N5YwtsMHQgJ`
- **Program Adresi:** `A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7`

1. `https://faucet.solana.com` üzerinden `3WVkLEKmsNgzXJu5z2i7NVD7FZ42CMCX3N5YwtsMHQgJ` adresine **2 Devnet SOL** gönder (public CLI airdrop rate-limit verdiği için web faucet 10 saniyede fonlar).
2. Proje kökünden tek komutu çalıştır — `.so` ikilisini Devnet’e deploy eder, `solana program show` ile doğrular ve yeni adresi `artifacts/devnet-deployment.json`, `fixtures/swap.idl.json` ve `fixtures/swap-usdc-sol.json` dosyalarına otomatik işler:

```bash
npx --no-install tsx scripts/deploy-devnet.ts --deploy && npm run verify:signing
```

## 2:45 demo kaydı

| Süre | Ekran ve anlatım |
| --- | --- |
| 0:00–0:20 | Sağlam swap. “Kullanıcı 100 USDC verip en az 0.62 SOL almak istiyor. IntentDiff üç katmanda da aynı bilgiyi doğruluyor.” |
| 0:20–0:55 | Builder drift, sonra decimal drift. İlkinde mesaj 0.60 SOL ve önizleme onu doğru gösteriyor. İkincide mesaj 0.62 SOL iken önizleme 6.2 SOL yazıyor. |
| 0:55–1:35 | Blind-Spot Lab. Minimum çıkışı yarıya indir ve `skip: "always"` aç. Değişen mesaj değerini, eşit kalan önizlemeleri ve kör nokta bulgusunu göster. |
| 1:35–2:05 | Legacy Stake Clock uyarısını göster. **Live Chain** sekmesinde tek tıkla gerçek Devnet Stake işlemini (`3gKCgRVB…KQGPW`) canlı RPC’den çekip gerçek dünya Clock açığının yakalanışını ve **Flow Collapse** sekmesinde 5→1 sRFC 41 indirgemesini göster. |
| 2:05–2:30 | Yayınlandıysa GitHub PR raporunu ve doğrulandıysa Devnet Explorer kaydını göster. Yerel demoda PR Markdown önizlemesini aç ve kopyala. |
| 2:30–2:45 | Canlı URL, GitHub repo ve MIT lisansı. Kaydı 2:45 civarında bitir. |

**İngilizce kısa açıklama**

IntentDiff Studio compares user intent, unsigned Solana messages, and Codama signing previews in CI. It mutates critical fields to reveal changes the signer would miss.
