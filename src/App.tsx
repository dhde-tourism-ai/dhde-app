import { SITE_ID } from './lib/siteMode'
import { lazy, Suspense, useEffect } from 'react'
import { useProductData } from './hooks/useProductData'
import { useHashRoute } from './hooks/useHashRoute'
import { useDataFallback } from './hooks/useDataFallback'
import type { ViewId } from './hooks/useHashRoute'
import { useLang } from './lib/i18n'
import { Icon } from './components/icons'
import type { IconName } from './lib/icons'
import { fmtDate } from './lib/format'
import { Loading, LoadError } from './components/StateMsg'

/** The published DHDE method paper (open access). */
const PAPER_URL = 'https://doi.org/10.1016/j.measurement.2026.122500'

// Every view is its own chunk (Leaflet for the map, recharts for Nodes and Strategy).
const MapView = lazy(() => import('./views/map/MapView'))
const StrategyView = import.meta.env.VITE_SITE ? () => null : lazy(() => import('./views/strategy/StrategyView'))
const NodesView = import.meta.env.VITE_SITE ? () => null : lazy(() => import('./views/nodes/NodesView'))
const SummaryView = import.meta.env.VITE_SITE ? () => null : lazy(() => import('./views/summary/SummaryView'))
const TransportView = import.meta.env.VITE_SITE ? () => null : lazy(() => import('./views/transport/TransportView'))
const SiteView = lazy(() => import('./views/site/SiteView'))

const TABS: { id: ViewId; en: string; ja: string; icon: IconName }[] = [
  { id: 'map', en: 'Map', ja: '地図', icon: 'map' },
  { id: 'nodes', en: 'Nodes', ja: 'ノード', icon: 'nodes' },
  { id: 'transport', en: 'Transport', ja: '交通', icon: 'bus' },
  { id: 'strategy', en: 'Strategy', ja: '戦略', icon: 'strategy' },
  { id: 'summary', en: 'Summary', ja: '概要', icon: 'home' },
]

function BrandMark() {
  // Six nodes on a flow arc: the product in one glyph.
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#17233a" />
      <path d="M6 22c4-9 9-12 20-13" stroke="#8b9dff" strokeWidth="2" fill="none" strokeLinecap="round" strokeDasharray="1 3.2" />
      <circle cx="7" cy="21.5" r="2.6" fill="#3987e5" />
      <circle cx="15.5" cy="13.5" r="3.4" fill="#8b9dff" />
      <circle cx="25" cy="9.3" r="2.2" fill="#d55181" />
    </svg>
  )
}

export default function App() {
  const data = useProductData()
  const { dashboard, registry, economics, strategy, live, routes, market, merged, realLoading } = data
  const [route, navigate] = useHashRoute()
  const { lang, setLang, t } = useLang()
  const fallback = useDataFallback()

  // #/site/<node>: one partner site, without the tabs; the chip shows that site's own data date.
  const site = route.view === 'site' ? (route.node ?? '') : null
  const siteNode = (SITE_ID || site !== null) ? registry.data?.nodes.find((n) => n.id === (SITE_ID || site)) : undefined
  const shared = (SITE_ID ? merged?.real?.nodes[SITE_ID]?.as_of.visitors : site !== null ? merged?.real?.nodes[site]?.as_of.visitors : merged?.real?.shared_date) ?? null
  const generated = shared ?? live.data?.generated_at ?? dashboard.data?.generated_at
  const isDemo = !SITE_ID && !shared && live.data?.demo

  // Phones show the language switch in the bottom-right corner (mobile-lang) so the tabs have room for labels.
  const renderLangToggle = (extra: string) => (
    <div className={`lang-toggle ${extra}`} role="group" aria-label={t('Language', '言語')}>
      <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
        EN
      </button>
      <button aria-pressed={lang === 'ja'} onClick={() => setLang('ja')} lang="ja">
        日本語
      </button>
      <button aria-pressed={lang === 'ar'} onClick={() => setLang('ar')} lang="ar">
        العربية
      </button>
    </div>
  )
  const langToggle = renderLangToggle('appbar-lang')
  // The browser tab's title in Arabic; English and Japanese keep index.html's.
  const title = `DHDE · ${lang === 'ar' ? t('Fukui Tourism Intelligence') : 'Fukui Tourism Intelligence'}`
  useEffect(() => {
    document.title = title
  }, [title])

  return (
    <div className={`app view-${route.view}`}>
      <header className="appbar">
        {SITE_ID || site !== null ? (
          <a className="brand" href={SITE_ID ? '#/map' : `#/site/${site}`}>
            <BrandMark />
            <span className="brand-name">
              {siteNode ? t(siteNode.name, siteNode.name_ja) : 'DHDE'}
              <span className="brand-site">{t('Visitor forecast', '来場予測')}</span>
            </span>
          </a>
        ) : (
          <a className="brand" href="#/map" aria-label="DHDE · Fukui Tourism Intelligence">
            <BrandMark />
            <span className="brand-name">
              DHDE<span className="dot">·</span>
              <span className="brand-sub">{t('Fukui Tourism Intelligence', '福井観光インテリジェンス')}</span>
            </span>
          </a>
        )}

        {(!SITE_ID && site === null) && (
          <nav className="tabs" aria-label={t('Views', 'ビュー')}>
            {TABS.map((tab) => (
              <a key={tab.id} href={`#/${tab.id}`} className="tab" aria-current={route.view === tab.id ? 'page' : undefined}>
                <Icon name={tab.icon} />
                <span className="tab-label">{t(tab.en, tab.ja)}</span>
              </a>
            ))}
          </nav>
        )}

        <div className="appbar-right">
          <a
            className="paper-chip"
            href={PAPER_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={t('Khanzada & Takemoto (2026), Measurement 287, 122500 (Elsevier, open access)', 'Khanzada・竹本 (2026)、Measurement 287, 122500（Elsevier、オープンアクセス）')}
          >
            <span className="paper-text">{t('Paper', '論文', 'البحث')}</span>
          </a>
          {generated && (
            <span className={`fresh-chip ${isDemo ? 'stale' : ''}`} title={
                isDemo
                  ? t('Live layers run on demo data', 'ライブレイヤーはデモデータです')
                  : SITE_ID || site !== null
                    ? t('Visitor counts up to this date', 'この日までの来場者実績')
                    : t('Real data up to this date (shared date across nodes); some layers still use demo data', 'この日までの実データ（全ノード共通日）。一部レイヤーはデモ')
              }>
              <span className="fresh-dot" aria-hidden="true"></span>
              <span className="fresh-text-long">{shared ? t('Real data to', '実データ') : t('Data', 'データ')}</span> {fmtDate(generated, lang)}
            </span>
          )}
          {langToggle}
        </div>
      </header>
      {renderLangToggle('mobile-lang')}

      {fallback && (
        <div className="saved-data-note" role="status">
          {fallback.date
            ? t(`Showing saved data from ${fmtDate(fallback.date, lang)}`, `${fmtDate(fallback.date, lang)}時点の保存データを表示中`, `عرض البيانات المحفوظة بتاريخ ${fmtDate(fallback.date, lang)}`)
            : t('Showing saved data', '保存データを表示中')}
        </div>
      )}

      <main id="main">
        {route.view === 'summary' && (
          <Suspense fallback={<Loading what={t('Loading summary…', '概要を読み込み中…')} />}>
            <SummaryView data={data} />
          </Suspense>
        )}

        {route.view === 'map' && (live.isLoading || realLoading) && <Loading what={t('Loading map…', '地図を読み込み中…')} />}
        {route.view === 'map' && !live.isLoading && !realLoading && (
          <Suspense fallback={<Loading what={t('Loading map…', '地図を読み込み中…')} />}>
            <MapView
              registry={registry.data}
              dashboard={dashboard.data}
              economics={economics.data}
              economicsError={economics.error}
              live={merged?.live ?? live.data}
              liveError={live.error}
              routes={routes.data}
              market={merged?.market ?? market.data}
              selectedId={route.node}
              onSelect={(id) => navigate({ view: 'map', node: id })}
              onOpenNode={(id) => navigate({ view: SITE_ID ? 'site' : 'nodes', node: id })}
            />
          </Suspense>
        )}

        {route.view === 'nodes' && (
          <Suspense fallback={<Loading what={t('Loading node dashboards…', 'ノードを読み込み中…')} />}>
            <NodesView data={data} selected={route.node} onSelect={(id) => navigate({ view: SITE_ID ? 'site' : 'nodes', node: id })} />
          </Suspense>
        )}

        {route.view === 'transport' && (
          <Suspense fallback={<Loading what={t('Loading transport…', '交通データを読み込み中…')} />}>
            <TransportView registry={registry.data} onOpenMap={(id) => (window.location.href = `?layers=transport#/map/${id}`)} />
          </Suspense>
        )}

        {site !== null && (live.isLoading || realLoading) && <Loading what={t('Loading…', '読み込み中…')} />}
        {site !== null && !live.isLoading && !realLoading && (
          <Suspense fallback={<Loading what={t('Loading…', '読み込み中…')} />}>
            <SiteView key={site} data={data} id={site} />
          </Suspense>
        )}

        {route.view === 'strategy' &&
          (strategy.isLoading ? (
            <Loading what={t('Loading strategic questions…', '戦略課題を読み込み中…')} />
          ) : strategy.error || !strategy.data ? (
            <LoadError file="strategic_questions.json" error={strategy.error} />
          ) : (
            <Suspense fallback={<Loading what={t('Loading strategy view…', '読み込み中…')} />}>
              <StrategyView data={strategy.data} focus={route.node} />
            </Suspense>
          ))}
      </main>

      {route.view !== 'map' && (
        <footer className="site-foot">
          DHDE · {t('Fukui Tourism Intelligence', '福井観光インテリジェンス')} · {t('Distributed Human Data Engine, Sakura Science Program. Node forecasts from the FTAS pipeline.', '分散型ヒューマンデータエンジン（さくらサイエンスプログラム）。ノード予測はFTASパイプラインより。')}
          {' · '}
          <a href={PAPER_URL} target="_blank" rel="noopener noreferrer">{t('Method paper: Measurement (Elsevier), 2026', '手法論文：Measurement（Elsevier）、2026年')}</a>
        </footer>
      )}
    </div>
  )
}
