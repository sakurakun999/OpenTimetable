export type ChangelogCategory = 'feature' | 'design' | 'performance' | 'fix' | 'policy' | 'api';

export type UpdateLevel = 'major' | 'feature' | 'quality';

export interface UpdateLevelInfo {
  name: string;
  shortName: string;
  description: string;
}

export const UPDATE_LEVELS: Record<UpdateLevel, UpdateLevelInfo> = {
  major: {
    name: 'メジャーリリース (Major Release / 大型刷新)',
    shortName: 'メジャー',
    description: '大きな変更や破壊的変更、システム基盤の大型刷新がある場合に実施'
  },
  feature: {
    name: 'フィーチャーリリース (Feature Release / 主格機能追加)',
    shortName: 'フィーチャー',
    description: '主格となる新機能の追加や主要機能の大幅拡張がある場合に実施'
  },
  quality: {
    name: 'クオリティリリース (Quality Release / 改善・UI調整・修正)',
    shortName: 'クオリティ',
    description: '小さな機能変更やUIの調整、バグ修正、パフォーマンス改善を行った時に実施'
  }
};

export interface ChangelogItem {
  category: ChangelogCategory;
  text: string;
  details?: string[];
}

export interface ChangelogRelease {
  version: string;
  editionName: string;
  codename?: string;
  codenameJp?: string;
  atomicNumber?: number;
  updateLevel?: UpdateLevel;
  date: string;
  title: string;
  summary: string;
  isLatest?: boolean;
  changes: ChangelogItem[];
}

export const CATEGORY_CONFIG: Record<
  ChangelogCategory,
  { label: string; bgClass: string; textClass: string; borderClass: string }
> = {
  feature: {
    label: '新機能',
    bgClass: 'bg-emerald-500/10 dark:bg-emerald-500/15',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    borderClass: 'border-emerald-500/30'
  },
  design: {
    label: 'UI / デザイン',
    bgClass: 'bg-purple-500/10 dark:bg-purple-500/15',
    textClass: 'text-purple-700 dark:text-purple-400',
    borderClass: 'border-purple-500/30'
  },
  performance: {
    label: 'パフォーマンス',
    bgClass: 'bg-blue-500/10 dark:bg-blue-500/15',
    textClass: 'text-blue-700 dark:text-blue-400',
    borderClass: 'border-blue-500/30'
  },
  fix: {
    label: '不具合修正',
    bgClass: 'bg-amber-500/10 dark:bg-amber-500/15',
    textClass: 'text-amber-700 dark:text-amber-400',
    borderClass: 'border-amber-500/30'
  },
  policy: {
    label: '規約・セキュリティ',
    bgClass: 'bg-rose-500/10 dark:bg-rose-500/15',
    textClass: 'text-rose-700 dark:text-rose-400',
    borderClass: 'border-rose-500/30'
  },
  api: {
    label: 'API / 連携',
    bgClass: 'bg-cyan-500/10 dark:bg-cyan-500/15',
    textClass: 'text-cyan-700 dark:text-cyan-400',
    borderClass: 'border-cyan-500/30'
  }
};

export const CHANGELOG_DATA: ChangelogRelease[] = [
  {
    version: 'v1.0.0',
    editionName: 'Hydrogen',
    codename: 'Hydrogen',
    codenameJp: '水素',
    atomicNumber: 1,
    updateLevel: 'major',
    date: '2026-11-08',
    title: 'OpenTimetable オープンソース初期リリース',
    summary: '学校・教育施設等の時間割配信・管理システム「OpenTimetable」をオープンソースとして初公開しました。',
    isLatest: true,
    changes: [
      {
        category: 'feature',
        text: 'リアルタイム時間割配信・管理プラットフォームの公開',
        details: [
          '今週・翌週のデイリー/ウィークリー時間割切り替え表示',
          '現在時刻に応じた進行中レッスンのリアルタイムハイライトとプログレス表示',
          'Supabase Auth による管理者ログインと直感的な時間割・時程編集機能'
        ]
      },
      {
        category: 'api',
        text: 'REST API & WebMCP (Model Context Protocol) ネイティブ対応',
        details: [
          '外部システム連携用 REST API (/api/schedule) の提供',
          'AIエージェントから直接呼び出し可能な WebMCP (/mcp) エンドポイント完備',
          'HTTP コンテンツネゴシエーション (Accept: text/markdown) によるエージェントフレンドリーな構造化データ返却'
        ]
      },
      {
        category: 'design',
        text: 'アクセシブルで洗練されたレスポンシブ UI',
        details: [
          'Tailwind CSS によるダークモード・ライトモード完全対応',
          'WCAG AA 基準に準拠したセマンティックHTMLとキーボードナビゲーション',
          'モバイル・タブレット・PC各画面での快適な操作性'
        ]
      },
      {
        category: 'performance',
        text: 'Cloudflare Workers & PWA による高速エッジ配信とオフライン対応',
        details: [
          'Service Worker (Workbox) によるアセットキャッシュとオフライン閲覧',
          'Cloudflare Workers による高速エッジルーティングとレートリミット保護'
        ]
      }
    ]
  }
];
