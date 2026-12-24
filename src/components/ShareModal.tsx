import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Github,
  Globe,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';

export interface GitHubShareConfig {
  repoUrl: string;
  pagesUrl: string;
  useGitHubBase: boolean;
}

interface ShareModalProps {
  open: boolean;
  shareTitle: string;
  shareDescription?: string;
  queryParams: Record<string, string>;
  gitHubConfig: GitHubShareConfig;
  onUpdateGitHubConfig: (next: GitHubShareConfig) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function derivePagesUrlFromRepo(repoUrl: string): string {
  const trimmed = repoUrl.trim().replace(/\/+$/, '').replace(/\.git$/, '');
  const match = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)$/i);
  if (!match) return '';
  const [, owner, repo] = match;
  if (repo.toLowerCase() === `${owner.toLowerCase()}.github.io`) {
    return `https://${owner}.github.io`;
  }
  return `https://${owner}.github.io/${repo}`;
}

function downloadGitHubWorkflowYml(): void {
  const yml = `name: Deploy Lagbe to GitHub Pages

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Install dependencies
        run: |
          if [ -f package-lock.json ]; then
            npm ci --legacy-peer-deps || npm install --legacy-peer-deps
          else
            npm install --legacy-peer-deps
          fi

      - name: Build with Vite (GitHub Pages subpath safe)
        run: npx vite build --base=./

      - name: Configure GitHub Pages
        uses: actions/configure-pages@v5
        with:
          enablement: true

      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
`;
  const blob = new Blob([yml], { type: 'text/yaml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'deploy-pages.yml';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ShareModal({
  open,
  shareTitle,
  shareDescription,
  queryParams,
  gitHubConfig,
  onUpdateGitHubConfig,
  onClose,
  onToast,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [showGitHubSettings, setShowGitHubSettings] = useState(false);
  const [repoInput, setRepoInput] = useState(gitHubConfig.repoUrl);
  const [pagesInput, setPagesInput] = useState(gitHubConfig.pagesUrl);
  const [useGitHub, setUseGitHub] = useState(gitHubConfig.useGitHubBase);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    setRepoInput(gitHubConfig.repoUrl);
    setPagesInput(gitHubConfig.pagesUrl);
    setUseGitHub(gitHubConfig.useGitHubBase);
  }, [open, gitHubConfig]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    let base = `${window.location.origin}${window.location.pathname}`;
    if (gitHubConfig.useGitHubBase && gitHubConfig.pagesUrl.trim()) {
      base = gitHubConfig.pagesUrl.trim().replace(/\/+$/, '') + '/';
    }
    try {
      const url = new URL(base);
      Object.entries(queryParams).forEach(([k, v]) => {
        if (v) url.searchParams.set(k, v);
      });
      return url.toString();
    } catch {
      return base;
    }
  }, [queryParams, gitHubConfig]);

  if (!open) return null;

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(
    shareDescription ? `${shareTitle} — ${shareDescription}` : shareTitle
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onToast('শেয়ার লিংক কপি হয়েছে');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast('লিংক কপি করা যায়নি');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) {
      await handleCopy();
      return;
    }
    try {
      await navigator.share({
        title: shareTitle,
        text: shareDescription || shareTitle,
        url: shareUrl,
      });
    } catch {
      // User cancelled native share
    }
  };

  const handleSaveGitHub = () => {
    const cleanRepo = repoInput.trim();
    const derived = cleanRepo ? derivePagesUrlFromRepo(cleanRepo) : '';
    const finalPages = pagesInput.trim() || derived;

    if (useGitHub && !finalPages) {
      onToast('GitHub Pages বা লাইভ সাইটের URL দিন');
      return;
    }

    onUpdateGitHubConfig({
      repoUrl: cleanRepo,
      pagesUrl: finalPages,
      useGitHubBase: useGitHub && Boolean(finalPages),
    });
    setPagesInput(finalPages);
    setShowGitHubSettings(false);
    onToast('GitHub লিংক সেটিংস সংরক্ষিত হয়েছে');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DCE3DE] bg-white p-6 shadow-xl dark:border-[#26352F] dark:bg-[#16211D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E8ECE9] pb-4 dark:border-[#25342E]">
          <div>
            <h2
              id="share-modal-title"
              className="text-xl font-bold text-[#17211E] dark:text-[#EAF1ED]"
            >
              লিংক শেয়ার করুন
            </h2>
            <p className="mt-0.5 line-clamp-1 text-sm text-[#54635D] dark:text-[#98ABA4]">
              {shareTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE3DE] text-[#4E5C56] transition-colors hover:bg-[#F1F5F2] dark:border-[#293933] dark:text-[#A4B5AE]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Share URL Box */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#54635D] dark:text-[#98ABA4]">
            <span>শেয়ারযোগ্য লিংক</span>
            {gitHubConfig.useGitHubBase && gitHubConfig.pagesUrl && (
              <span className="inline-flex items-center gap-1 text-[#0F5C4D] dark:text-[#5FD1AF]">
                <Github className="h-3.5 w-3.5" />
                GitHub Pages সক্রিয়
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#D4DCD6] bg-[#F8FAF8] p-2 dark:border-[#2B3D36] dark:bg-[#111A16]">
            <input
              type="text"
              readOnly
              value={shareUrl}
              aria-label="শেয়ার লিংক"
              onClick={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 bg-transparent px-2 text-xs text-[#17211E] focus:outline-none dark:text-[#EAF1ED]"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[#0F5C4D] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B4A3E] whitespace-nowrap dark:bg-[#4FC3A1] dark:text-[#08241B]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'কপি হয়েছে' : 'কপি'}
            </button>
          </div>
        </div>

        {/* Social & Direct Share Channels */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <a
            href={`https://wa.me/?text=${encodedText}%20${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#E5F2ED] hover:border-[#0F5C4D]/40 whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED] dark:hover:bg-[#19332A]"
          >
            <MessageCircle className="h-4 w-4 text-[#168A4E] dark:text-[#4FC3A1]" />
            WhatsApp
          </a>

          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#EDF2FA] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED] dark:hover:bg-[#1B2535]"
          >
            <Globe className="h-4 w-4 text-[#1877F2]" />
            Facebook
          </a>

          <a
            href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#EBF5FA] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED] dark:hover:bg-[#192833]"
          >
            <Send className="h-4 w-4 text-[#229ED9]" />
            Telegram
          </a>

          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED] dark:hover:bg-[#1E2C27]"
          >
            <Share2 className="h-4 w-4 text-[#0F5C4D] dark:text-[#5FD1AF]" />
            আরও অ্যাপ
          </button>
        </div>

        {/* GitHub Repo & GitHub Pages Link Integration */}
        <div className="mt-6 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-4 dark:border-[#25342E] dark:bg-[#111A16]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Github className="h-4 w-4 text-[#17211E] dark:text-[#EAF1ED]" />
              <span className="text-sm font-bold text-[#17211E] dark:text-[#EAF1ED]">
                GitHub থেকে লিংক শেয়ার সেটআপ
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowGitHubSettings((prev) => !prev)}
              className="text-xs font-semibold text-[#0F5C4D] underline-offset-2 hover:underline dark:text-[#5FD1AF]"
            >
              {showGitHubSettings ? 'লুকান' : 'সেটআপ করুন'}
            </button>
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#54635D] dark:text-[#98ABA4]">
            আপনার GitHub রিপোজিটরি বা GitHub Pages-এর ঠিকানা যুক্ত করলে শেয়ার করা সব লিংক সরাসরি আপনার GitHub সাইটে নিয়ে যাবে।
          </p>

          {gitHubConfig.repoUrl && !showGitHubSettings && (
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <a
                href={gitHubConfig.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0F5C4D] hover:underline dark:text-[#5FD1AF]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                GitHub রিপোজিটরি দেখুন
              </a>
              <button
                type="button"
                onClick={downloadGitHubWorkflowYml}
                className="inline-flex items-center gap-1 font-semibold text-[#4E5C56] hover:underline dark:text-[#A4B5AE]"
              >
                <Download className="h-3.5 w-3.5" />
                GitHub Pages অ্যাকশন ফাইল (.yml)
              </button>
            </div>
          )}

          {showGitHubSettings && (
            <div className="mt-4 space-y-3 border-t border-[#E4EAE6] pt-3.5 dark:border-[#24322C]">
              <div>
                <label htmlFor="gh-repo" className="mb-1 block text-xs font-semibold">
                  GitHub রিপোজিটরি লিংক
                </label>
                <input
                  id="gh-repo"
                  type="url"
                  placeholder="https://github.com/username/lagbe"
                  value={repoInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRepoInput(val);
                    const autoPages = derivePagesUrlFromRepo(val);
                    if (autoPages) {
                      setPagesInput(autoPages);
                    }
                  }}
                  className="min-h-[40px] w-full rounded-lg border border-[#D4DCD6] bg-white px-3 py-1.5 text-xs focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#16211D]"
                />
              </div>

              <div>
                <label htmlFor="gh-pages" className="mb-1 block text-xs font-semibold">
                  GitHub Pages / লাইভ ডোমেইন লিংক
                </label>
                <input
                  id="gh-pages"
                  type="url"
                  placeholder="https://username.github.io/lagbe"
                  value={pagesInput}
                  onChange={(e) => setPagesInput(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-[#D4DCD6] bg-white px-3 py-1.5 text-xs focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#16211D]"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#17211E] dark:text-[#EAF1ED]">
                <input
                  type="checkbox"
                  checked={useGitHub}
                  onChange={(e) => setUseGitHub(e.target.checked)}
                  className="h-4 w-4 rounded border-[#B9C6BE] accent-[#0F5C4D]"
                />
                শেয়ার লিংক তৈরিতে এই GitHub Pages ঠিকানা ব্যবহার করুন
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={downloadGitHubWorkflowYml}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4DCD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] dark:border-[#2B3D36] dark:bg-[#16211D] dark:text-[#EAF1ED]"
                >
                  <Download className="h-3.5 w-3.5" />
                  deploy-pages.yml ডাউনলোড
                </button>

                <button
                  type="button"
                  onClick={handleSaveGitHub}
                  className="inline-flex min-h-[36px] items-center rounded-lg bg-[#0F5C4D] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B4A3E] dark:bg-[#4FC3A1] dark:text-[#08241B]"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
