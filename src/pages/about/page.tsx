import { Link } from 'react-router-dom';
import EditorialHero from '../../components/feature/EditorialHero';
import Header from '../../components/feature/Header';
import Footer from '../../components/feature/Footer';
import { siteContent } from '../../content/site';
import { CARE_PILLARS } from '../../content/carePillars';
import {
  ABOUT_APPROACH_HEADING,
  ABOUT_BUSINESS_HEADING,
  ABOUT_CLOSING,
  ABOUT_HERO,
  ABOUT_SELECTION_HEADING,
  ABOUT_SELECTION_PRINCIPLES,
  ABOUT_STORY,
  ABOUT_TALK,
} from '../../content/about';

const textLink = 'inline-flex min-h-11 items-center gap-3 text-sm font-medium text-brand underline decoration-brand/30 underline-offset-8 transition-colors hover:decoration-brand focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand';
const eyebrow = 'text-xs font-medium tracking-[0.18em] text-[#6E6662]';
const heading = 'text-3xl font-medium leading-snug text-brand md:text-4xl md:leading-10';


export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#F7F6F3] font-sans text-gray-500">
      <Header />
      <main className="pt-24">
        <EditorialHero
          image="/images/lucissi-v5/about-hero.webp"
          alt="選品工作桌前，仔細閱讀護理產品包裝的女性"
          eyebrow="ABOUT LUCISSI CARE"
          title={ABOUT_HERO.title}
          description={ABOUT_HERO.description}
        >
          <a href="#our-story" className={`${textLink} mt-6`}>
            認識 LUCISSI <span aria-hidden="true">↓</span>
          </a>
        </EditorialHero>

        <section id="our-story" aria-labelledby="story-title" className="scroll-mt-28 bg-white py-16 md:py-24">
          <div className="mx-auto grid max-w-6xl gap-8 px-6 md:grid-cols-[1fr_1.3fr] md:gap-20 md:px-10">
            <div>
              <p className={eyebrow}>OUR STORY</p>
              <h2 id="story-title" className={`${heading} mt-5 whitespace-pre-line`}>
                {ABOUT_STORY.heading.replace('，', '，\n')}
              </h2>
            </div>
            <div className="space-y-5 text-base leading-8">
              {ABOUT_STORY.paragraphs.map((text) => <p key={text}>{text}</p>)}
            </div>
          </div>
        </section>

        <section aria-labelledby="selection-title" className="py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-6 md:px-10">
            <div className="mb-10 md:mb-14">
              <p className={eyebrow}>OUR SELECTION</p>
              <h2 id="selection-title" className={`${heading} mt-5`}>{ABOUT_SELECTION_HEADING}</h2>
            </div>
            <div className="grid items-start gap-10 md:grid-cols-2 md:gap-16 lg:gap-24">
              <figure className="md:sticky md:top-32">
                <img
                  src="/images/lucissi-v5/about-saengak-portrait.webp"
                  alt="擺放於淺色層架上的私密清潔、噴霧與濕巾選品"
                  className="aspect-4/5 w-full object-cover"
                  width={768}
                  height={960}
                  loading="lazy"
                />
                <figcaption className="mt-4 text-xs tracking-wider text-[#6E6662]">從每天會用到的細節，開始挑選。</figcaption>
              </figure>
              <div className="divide-y divide-[#D9CAC9]">
                {CARE_PILLARS.map((pillar, index) => (
                  <article key={pillar.id} className="py-6 first:pt-0 last:pb-0">
                    <p className={eyebrow}>{String(index + 1).padStart(2, '0')} / {pillar.eyebrow}</p>
                    <h3 className="mt-3 text-2xl font-medium text-brand">{pillar.name}</h3>
                    <p className="mt-3 text-base leading-8">{pillar.description}</p>
                    <Link to={`/products?category=${pillar.name}`} className={`${textLink} mt-4`}>探索{pillar.name} <span aria-hidden="true">↗</span></Link>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="approach-title" className="bg-white py-16 md:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-[1.15fr_1fr] md:gap-16 md:px-10 lg:gap-24">
            <div>
              <p className={eyebrow}>THOUGHTFULLY CHOSEN</p>
              <h2 id="approach-title" className={`${heading} mt-5`}>{ABOUT_APPROACH_HEADING}</h2>
              <div className="mt-8 divide-y divide-[#E8DFDB]">
                {ABOUT_SELECTION_PRINCIPLES.map((principle) => (
                  <div key={principle.number} className="flex gap-5 py-6 first:pt-0 last:pb-0">
                    <span aria-hidden="true" className="pt-1 text-xs tracking-widest text-[#6E6662]">{principle.number}</span>
                    <div>
                      <h3 className="text-lg font-medium text-brand">{principle.title}</h3>
                      <p className="mt-2 text-sm leading-7 md:text-base md:leading-6">{principle.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <img
              src="/images/lucissi-v5/about-daily-portrait.webp"
              alt="出門前，將日常護理噴霧放入肩背包的女性"
              className="aspect-3/4 w-full object-cover"
              width={768}
              height={1024}
              loading="lazy"
            />
          </div>
        </section>

        <section aria-labelledby="talk-title" className="bg-[#EDE2DE] py-16 md:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-[0.85fr_1fr] md:gap-20 md:px-10 lg:gap-28">
            <img
              src="/images/lucissi-v5/about-balance-portrait.webp"
              alt="穿著柔粉色上衣的女性，在窗邊安靜休息"
              className="aspect-4/5 w-full object-cover"
              width={768}
              height={960}
              loading="lazy"
            />
            <div>
              <p className={eyebrow}>LUCISSI Talk｜私密對話</p>
              <h2 id="talk-title" className={`${heading} mt-5 whitespace-pre-line`}>{ABOUT_TALK.heading.replace('，', '，\n')}</h2>
              <div className="mt-6 space-y-4 text-base leading-8">
                {ABOUT_TALK.paragraphs.map((text) => <p key={text}>{text}</p>)}
              </div>
              <Link to="/community" className={`${textLink} mt-6`}>走進私密對話 <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="shop-title" className="bg-brand px-6 py-16 text-center text-white md:py-20">
          <div className="mx-auto max-w-2xl">
            <p className="text-xs tracking-[0.18em] text-blush">A LITTLE CARE, EVERY DAY</p>
            <h2 id="shop-title" className="mt-5 text-3xl font-medium leading-snug text-white md:text-4xl md:leading-10">{ABOUT_CLOSING.heading}</h2>
            <p className="mt-5 text-base leading-8 text-blush">{ABOUT_CLOSING.body}</p>
            <Link to="/products" className="mt-8 inline-flex min-h-12 items-center justify-center gap-6 bg-[#F7F6F3] px-8 py-3 text-sm font-medium text-brand transition-colors hover:bg-blush focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              開始選購 <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <section aria-labelledby="business-title" className="px-6 py-12 md:px-10 md:py-14">
          <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-[1fr_3fr] md:gap-12">
            <h2 id="business-title" className="text-base font-medium text-brand">{ABOUT_BUSINESS_HEADING}</h2>
            <dl className="grid gap-6 text-sm leading-6 sm:grid-cols-2">
              <div><dt className="text-xs text-[#6E6662]">營運公司</dt><dd className="mt-1">{siteContent.legalName}</dd></div>
              <div><dt className="text-xs text-[#6E6662]">統一編號</dt><dd className="mt-1">{siteContent.taxId}</dd></div>
              <div><dt className="text-xs text-[#6E6662]">登記地址</dt><dd className="mt-1">{siteContent.registeredAddress}</dd></div>
              <div><dt className="text-xs text-[#6E6662]">公司信箱</dt><dd className="mt-1"><a href={`mailto:${siteContent.companyEmail}`} className="break-all underline underline-offset-4 hover:text-brand">{siteContent.companyEmail}</a></dd></div>
            </dl>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
