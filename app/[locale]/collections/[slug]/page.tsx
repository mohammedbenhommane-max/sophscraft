import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getCollectionBySlug, getProductsByCollection } from '@/lib/sanity/queries'
import { urlFor } from '@/lib/sanity/image'
import CollectionFilter from '@/components/CollectionFilter'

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
  const [collection, products] = await Promise.all([
    getCollectionBySlug(params.slug),
    getProductsByCollection(params.slug),
  ])
  if (!collection) return { title: 'Collection introuvable' }
  const name = params.locale === 'en' ? collection.nameEN : collection.nameFR
  const description =
    (params.locale === 'en' ? collection.descriptionEN : collection.description) ??
    (params.locale === 'en'
      ? `Discover our ${name} collection — handmade artisan jewelry by SophsCraft.`
      : `Découvrez notre collection ${name} — bijoux artisanaux faits main par SophsCraft.`)
  // Image de partage : celle de la collection, sinon la photo du premier bijou
  const shareImage = collection.image ?? products.find((p) => p.images?.[0])?.images?.[0]
  const imageUrl = shareImage ? urlFor(shareImage).width(1200).url() : undefined
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sophscraft.com'
  const frUrl = `${base}/collections/${params.slug}`
  const enUrl = `${base}/en/collections/${params.slug}`
  return {
    title: name,
    description,
    alternates: {
      canonical: params.locale === 'fr' ? frUrl : enUrl,
      languages: { fr: frUrl, en: enUrl },
    },
    openGraph: {
      title: name,
      description,
      ...(imageUrl && { images: [{ url: imageUrl, width: 1200, height: 630, alt: name }] }),
    },
  }
}

export default async function CollectionPage({ params: paramsPromise }: Props) {
  const params = await paramsPromise
  setRequestLocale(params.locale)
  const { slug, locale } = params
  const t = await getTranslations('collections')

  const [collection, sanityProducts] = await Promise.all([
    getCollectionBySlug(slug),
    getProductsByCollection(slug),
  ])

  if (!collection) notFound()

  const collectionName = locale === 'en' ? collection.nameEN : collection.nameFR
  const collectionDescription = locale === 'en' ? collection.descriptionEN : collection.description

  const products = sanityProducts.map((p) => ({
    id: p._id,
    slug: p.slug,
    nameFR: p.nameFR,
    nameEN: p.nameEN,
    price: p.price,
    images: p.images?.map((img) => urlFor(img).width(600).url()) ?? [],
    isSoldOut: p.isSoldOut,
  }))

  return (
    <div className="pt-16">
      {/* Header */}
      <div className="bg-beige/40 py-20 text-center">
        <p className="text-gold-ink text-xs uppercase tracking-[0.3em] mb-3">{t('title')}</p>
        <h1 className="font-serif text-5xl text-charcoal">{collectionName}</h1>
        {collectionDescription && (
          <p className="text-muted text-sm mt-3 max-w-xl mx-auto leading-relaxed">{collectionDescription}</p>
        )}
        <p className="text-muted text-xs mt-2">
          {products.length === 1 ? t('pieces', { count: products.length }) : t('piecesPlural', { count: products.length })}
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-16">
        <CollectionFilter products={products} />
      </div>
    </div>
  )
}
