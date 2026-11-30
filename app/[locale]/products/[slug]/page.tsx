import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import { PortableText } from '@portabletext/react'
import { getProductBySlug, getProductsByCollection } from '@/lib/sanity/queries'
import { urlFor } from '@/lib/sanity/image'
import { cleanProductName, portableTextToPlain } from '@/lib/seo'
import { merchantReturnPolicy, offerShippingDetails } from '@/lib/shop'
import ProductCard from '@/components/ProductCard'
import AddToCartButton from './AddToCartButton'
import ProductGallery from './ProductGallery'

// Page mise en cache, régénérée au plus toutes les 60 s (contenu Sanity)
export const revalidate = 60

// Aucune page générée au build : chacune est créée à la première visite puis mise en cache
export function generateStaticParams() {
  return []
}

type Props = {
  params: Promise<{ slug: string; locale: string }>
}

export async function generateMetadata({ params: paramsPromise }: Props): Promise<Metadata> {
  const params = await paramsPromise
  const product = await getProductBySlug(params.slug)
  if (!product) return { title: 'Produit introuvable' }
  const name = cleanProductName(params.locale === 'en' ? product.nameEN : product.nameFR)
  const description =
    params.locale === 'en'
      ? `${name} — Handmade artisan jewelry by SophsCraft. Price: ${product.price.toFixed(2)} €`
      : `${name} — Bijou artisanal fait main par SophsCraft. Prix : ${product.price.toFixed(2)} €`
  const imageUrl = product.images?.[0] ? urlFor(product.images[0]).width(1200).url() : undefined
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sophscraft.com'
  const frUrl = `${base}/products/${params.slug}`
  const enUrl = `${base}/en/products/${params.slug}`
  return {
    title: name,
    description,
    // Les fiches anglaises reprennent encore le texte français : on les garde hors de Google
    // (sans lien hreflang depuis la fiche française) jusqu'à leur traduction
    alternates: { canonical: params.locale === 'fr' ? frUrl : enUrl },
    ...(params.locale === 'en' && { robots: { index: false, follow: true } }),
    openGraph: {
      title: name,
      description,
      type: 'website',
      ...(imageUrl && { images: [{ url: imageUrl, width: 1200, height: 1200, alt: name }] }),
    },
  }
}

export default async function ProductPage({ params: paramsPromise }: Props) {
  const params = await paramsPromise
  setRequestLocale(params.locale)
  const { slug, locale } = params
  const t = await getTranslations('product')

  const product = await getProductBySlug(slug)
  if (!product) notFound()

  const name = locale === 'en' ? product.nameEN : product.nameFR
  const description = locale === 'en' ? product.descriptionEN : product.descriptionFR
  const imageUrls = product.images?.map((img) => urlFor(img).width(900).url()) ?? []
  const collectionSlug = product.collection?.slug ?? ''
  const collectionName = locale === 'en' ? product.collection?.nameEN : product.collection?.nameFR

  // Les 4 produits suivants de la collection : chaque fiche reçoit ainsi des liens depuis d'autres fiches
  const siblings = collectionSlug ? await getProductsByCollection(collectionSlug) : []
  const position = siblings.findIndex((p) => p.slug === product.slug)
  const related = [...siblings.slice(position + 1), ...siblings.slice(0, position)]
    .filter((p) => !p.isSoldOut)
    .slice(0, 4)
    .map((p) => ({
      id: p._id,
      slug: p.slug,
      nameFR: p.nameFR,
      nameEN: p.nameEN,
      price: p.price,
      images: p.images?.map((img) => urlFor(img).width(600).url()) ?? [],
      isSoldOut: p.isSoldOut,
    }))

  const cartProduct = {
    id: product._id,
    slug: product.slug,
    nameFR: product.nameFR,
    nameEN: product.nameEN,
    price: product.price,
    images: imageUrls,
    isSoldOut: product.isSoldOut,
  }

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sophscraft.com'
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Collections', item: `${base}/collections` },
      { '@type': 'ListItem', position: 2, name: collectionName ?? collectionSlug, item: `${base}/collections/${collectionSlug}` },
      { '@type': 'ListItem', position: 3, name, item: `${base}/products/${product.slug}` },
    ],
  }

  const productUrl = `${base}${locale === 'en' ? '/en' : ''}/products/${product.slug}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: cleanProductName(name),
    description: portableTextToPlain(description) || undefined,
    sku: product._id,
    url: productUrl,
    image: imageUrls,
    offers: {
      '@type': 'Offer',
      url: productUrl,
      price: product.price,
      priceCurrency: 'EUR',
      availability: product.isSoldOut
        ? 'https://schema.org/SoldOut'
        : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: 'SophsCraft' },
      shippingDetails: offerShippingDetails,
      hasMerchantReturnPolicy: merchantReturnPolicy,
    },
    brand: { '@type': 'Brand', name: 'SophsCraft' },
  }

  return (
    <div className="pt-16 min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-6xl mx-auto px-4 py-16">
        <nav className="mb-8 text-xs text-muted uppercase tracking-widest flex gap-2 items-center">
          <Link href="/collections" className="hover:text-gold transition-colors">Collections</Link>
          <span>/</span>
          <Link href={`/collections/${collectionSlug}`} className="hover:text-gold transition-colors capitalize">
            {collectionName ?? collectionSlug}
          </Link>
          <span>/</span>
          <span className="text-charcoal">{name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
          {/* Galerie */}
          <div className="space-y-4">
            {imageUrls.length > 0 ? (
              <ProductGallery images={imageUrls} name={name} />
            ) : (
              <div className="aspect-square bg-beige rounded-sm flex items-center justify-center">
                <svg className="w-16 h-16 text-gold-light" fill="none" stroke="currentColor" strokeWidth={0.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                </svg>
              </div>
            )}
          </div>

          {/* Infos produit */}
          <div className="lg:sticky lg:top-24 self-start space-y-6">
            <div>
              <p className="text-gold-ink text-xs uppercase tracking-widest mb-2">{collectionName}</p>
              <h1 className="font-serif text-4xl text-charcoal">{name}</h1>
            </div>

            <p className="font-serif text-2xl text-charcoal">{product.price.toFixed(2)} €</p>

            {product.variants && product.variants.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-widest text-muted mb-2">Taille</p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <span key={v.size} className={`px-3 py-1.5 text-xs border ${v.available ? 'border-charcoal text-charcoal' : 'border-beige text-muted line-through'}`}>
                      {v.size}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {description && description.length > 0 && (
              <div className="prose prose-sm text-muted max-w-none">
                <PortableText value={description} />
              </div>
            )}

            <div className="pt-4">
              <AddToCartButton product={cartProduct} locale={locale} />
            </div>

            <div className="border-t border-beige pt-6 space-y-3 text-xs text-muted">
              <div className="flex gap-3 items-start">
                <svg className="w-4 h-4 mt-0.5 text-gold flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                </svg>
                <span>{t('delivery')}</span>
              </div>
              <div className="flex gap-3 items-start">
                <svg className="w-4 h-4 mt-0.5 text-gold flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
                </svg>
                <span>{t('handmade')}</span>
              </div>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-20 border-t border-beige pt-12">
            <h2 className="font-serif text-2xl text-charcoal mb-8">{t('related')}</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
