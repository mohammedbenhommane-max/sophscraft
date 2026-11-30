import Link from 'next/link'
import Image from 'next/image'
import { getTranslations } from 'next-intl/server'
import { BUSINESS, PRESS } from '@/lib/business'

// Replace with your own photo at: /public/images/about.jpg
const ABOUT_IMAGE = 'https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=800&q=80'

export default async function AboutSection() {
  const t = await getTranslations('about')

  return (
    <section className="py-32 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          {/* Visuel */}
          <div className="relative order-2 lg:order-1">
            <div className="absolute -top-4 -left-4 w-full h-full border border-gold/20" />
            <div className="relative aspect-[4/5] overflow-hidden">
              <Image
                src={ABOUT_IMAGE}
                alt="SophsCraft atelier"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute top-4 left-4 w-8 h-8 border-t border-l border-gold/60 pointer-events-none" />
              <div className="absolute top-4 right-4 w-8 h-8 border-t border-r border-gold/60 pointer-events-none" />
              <div className="absolute bottom-4 left-4 w-8 h-8 border-b border-l border-gold/60 pointer-events-none" />
              <div className="absolute bottom-4 right-4 w-8 h-8 border-b border-r border-gold/60 pointer-events-none" />
            </div>
          </div>

          {/* Texte */}
          <div className="order-1 lg:order-2">
            <p className="text-gold-ink text-xs uppercase tracking-[0.3em] mb-4">{t('tag')}</p>
            <h2 className="font-serif text-4xl lg:text-5xl text-charcoal leading-tight mb-8">
              {t('title').split('\n').map((line, i) => (
                <span key={i} className="block">{line}</span>
              ))}
            </h2>
            <div className="w-10 h-px bg-gold mb-8" />
            <div className="space-y-5 text-muted text-sm leading-relaxed">
              <p>{t('p1')}</p>
              <p>{t('p2')}</p>
              <p>{t('p3')}</p>
              <p>{t('location')}</p>
            </div>
            <p className="mt-6 text-sm text-charcoal">
              <span className="font-serif text-base">{BUSINESS.founder}</span>
              <span className="text-muted"> — {t('founderRole')}</span>
            </p>
            <a
              href={PRESS.leSoir}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-gold-ink hover:text-gold transition-colors"
            >
              {t('pressLeSoir')}
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>

            <div className="mt-10 flex flex-col sm:flex-row gap-6">
              <div className="text-center sm:text-left">
                <p className="font-serif text-3xl text-charcoal">133+</p>
                <p className="text-xs uppercase tracking-widest text-muted mt-1">{t('stat1Label')}</p>
              </div>
              <div className="hidden sm:block w-px bg-beige" />
              <div className="text-center sm:text-left">
                <p className="font-serif text-3xl text-charcoal">100%</p>
                <p className="text-xs uppercase tracking-widest text-muted mt-1">{t('stat2Label')}</p>
              </div>
              <div className="hidden sm:block w-px bg-beige" />
              <a href={BUSINESS.mapsUrl} target="_blank" rel="noopener noreferrer" className="group text-center sm:text-left">
                <p className="font-serif text-3xl text-charcoal group-hover:text-gold transition-colors">5/5</p>
                <p className="text-xs uppercase tracking-widest text-muted mt-1 group-hover:text-gold transition-colors">{t('stat3Label')}</p>
              </a>
            </div>

            <div className="mt-10">
              <Link
                href="/sur-mesure"
                className="inline-block border border-charcoal text-charcoal px-8 py-3.5 text-xs uppercase tracking-widest hover:bg-charcoal hover:text-cream transition-all duration-300"
              >
                {t('cta')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
