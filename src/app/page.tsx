'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Download,
  Link as LinkIcon,
  Search,
  Loader2,
  Music,
  Video,
  AlertCircle,
} from 'lucide-react';
import { cn, formatBytes, formatDuration } from '@/lib/utils';

interface VideoInfo {
  id: string;
  title: string;
  thumbnail: string;
  duration: number;
  uploader: string;
  formats: Array<{
    format_id: string;
    ext: string;
    resolution: string;
    filesize?: number;
    filesize_approx?: number;
    vcodec: string;
    acodec: string;
    note: string;
  }>;
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const fetchInfo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!url) return;

    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      const response = await fetch(`/api/info?url=${encodeURIComponent(url)}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch video information');
      }

      setInfo(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (
    formatId: string,
    ext: string,
    title: string,
    size?: number,
  ) => {
    setDownloadingId(formatId);
    try {
      let safeTitle = title
        .replace(/[<>:"/\\|?*]/g, '_')
        .trim();
      if (!safeTitle) safeTitle = 'download';
      const filename = `${safeTitle}.${ext}`;
      const downloadUrl = `/api/download?url=${encodeURIComponent(url)}&format=${encodeURIComponent(formatId)}&filename=${encodeURIComponent(filename)}${size ? `&size=${size}` : ''}`;
      

      // Use an invisible anchor tag to trigger the download.
      // This is more reliable across browsers (like Chrome) and allows forcing the filename client-side.
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err: any) {
      setError('Failed to start download');
    } finally {
      // We reset downloading state after a short delay since window.location.href doesn't give us a callback
      setTimeout(() => setDownloadingId(null), 2000);
    }
  };

  return (
    <div className='min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-purple-500/30'>
      {/* Background Gradients */}
      <div className='fixed inset-0 overflow-hidden pointer-events-none'>
        <div className='absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-purple-900/20 blur-[120px] rounded-full' />
        <div className='absolute top-[20%] -right-[10%] w-[30%] h-[30%] bg-blue-900/20 blur-[100px] rounded-full' />
      </div>

      <main className='relative z-10 max-w-4xl mx-auto px-6 py-16 md:py-24'>
        {/* Header */}
        <div className='text-center mb-12 space-y-4'>
          <div className='inline-flex items-center justify-center p-3 bg-gradient-to-br from-purple-500 to-blue-600 rounded-2xl shadow-lg shadow-purple-500/20 mb-4'>
            <Download className='w-8 h-8 text-white' />
          </div>
          <h1 className='text-4xl md:text-6xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white to-zinc-400'>
            Multi Downloader
          </h1>
          <p className='text-zinc-400 text-lg max-w-lg mx-auto'>
            Download high-quality media from YouTube and thousands of other
            platforms, instantly.
          </p>
        </div>

        {/* Search Bar */}
        <div className='max-w-2xl mx-auto mb-16'>
          <form onSubmit={fetchInfo} className='relative group'>
            <div className='absolute inset-0 bg-gradient-to-r from-purple-500/20 to-blue-500/20 rounded-2xl blur-xl transition-opacity opacity-0 group-focus-within:opacity-100' />
            <div className='relative flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 rounded-2xl focus-within:border-zinc-700 transition-all'>
              <div className='flex flex-1 items-center bg-zinc-800/50 sm:bg-transparent rounded-xl sm:rounded-none'>
                <div className='pl-4 text-zinc-500 hidden sm:block'>
                  <LinkIcon className='w-5 h-5' />
                </div>
                <input
                  type='text'
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder='Paste video link here (e.g. YouTube, Twitter, Instagram...)'
                  className='flex-1 bg-transparent border-none focus:ring-0 text-zinc-100 placeholder:text-zinc-600 py-3 px-4 sm:px-2 text-base sm:text-lg w-full'
                />
              </div>
              <button
                type='submit'
                disabled={loading || !url}
                suppressHydrationWarning
                className='w-full sm:w-auto bg-white text-black hover:bg-zinc-200 disabled:opacity-50 disabled:hover:bg-white px-6 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2'
              >
                {loading ? (
                  <Loader2 className='w-5 h-5 animate-spin' />
                ) : (
                  <Search className='w-5 h-5' />
                )}
                <span>{loading ? 'Fetching...' : 'Analyze'}</span>
              </button>
            </div>
          </form>

          {error && (
            <div className='mt-4 p-4 bg-red-900/20 border border-red-500/50 rounded-xl flex items-center gap-3 text-red-200 animate-in fade-in slide-in-from-top-2'>
              <AlertCircle className='w-5 h-5 shrink-0' />
              <p className='text-sm font-medium'>{error}</p>
            </div>
          )}
        </div>

        {/* Results */}
        {info && (
          <div className='grid grid-cols-1 md:grid-cols-12 gap-8 animate-in fade-in zoom-in-95 duration-500'>
            {/* Thumbnail & Info Card */}
            <div className='md:col-span-5 space-y-6'>
              <div className='relative aspect-video rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-900 shadow-2xl group'>
                <Image
                  src={info.thumbnail}
                  alt={info.title}
                  fill
                  className='object-cover group-hover:scale-105 transition-transform duration-700'
                  unoptimized
                />
                <div className='absolute bottom-3 right-3 px-2 py-1 bg-black/80 backdrop-blur-md rounded-md text-xs font-mono text-white'>
                  {formatDuration(info.duration)}
                </div>
              </div>

              <div className='space-y-2'>
                <h2 className='text-xl font-bold line-clamp-2 leading-tight'>
                  {info.title}
                </h2>
                <p className='text-zinc-500 font-medium'>{info.uploader}</p>
              </div>
            </div>

            {/* Formats List */}
            <div className='md:col-span-7 bg-zinc-900/30 backdrop-blur-md border border-zinc-800 rounded-3xl overflow-hidden shadow-xl'>
              <div className='p-6 border-b border-zinc-800 bg-white/[0.02]'>
                <h3 className='font-semibold text-lg flex items-center gap-2'>
                  <Download className='w-5 h-5 text-purple-400' />
                  Available Formats
                </h3>
              </div>

              <div className='divide-y divide-zinc-800 max-h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800'>
                {info.formats
                  .filter(
                    (f) =>
                      f.resolution !== 'audio only' ||
                      (f.acodec !== 'none' && f.vcodec === 'none'),
                  )
                  .sort((a, b) => {
                    if (a.resolution === 'audio only') return 1;
                    if (b.resolution === 'audio only') return -1;
                    return parseInt(b.resolution) - parseInt(a.resolution);
                  })
                  .map((f, i) => (
                    <div
                      key={f.format_id + i}
                      className='p-4 hover:bg-white/[0.02] transition-colors group'
                    >
                      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                        <div className='flex items-center gap-4'>
                          <div
                            className={cn(
                              'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                              f.resolution === 'audio only'
                                ? 'bg-blue-500/10 text-blue-400'
                                : 'bg-purple-500/10 text-purple-400',
                            )}
                          >
                            {f.resolution === 'audio only' ? (
                              <Music className='w-5 h-5' />
                            ) : (
                              <Video className='w-5 h-5' />
                            )}
                          </div>
                          <div className='flex-1 min-w-0'>
                            <div className='flex flex-wrap items-center gap-2'>
                              <span className='font-bold text-zinc-200 truncate'>
                                {f.resolution === 'audio only'
                                  ? 'Audio High Quality'
                                  : f.resolution}
                              </span>
                              <span className='text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 shrink-0'>
                                {f.ext}
                              </span>
                            </div>
                            <div className='text-xs text-zinc-500 mt-0.5 font-medium flex items-center gap-1.5 flex-wrap'>
                              <span>
                                {f.vcodec !== 'none' && f.acodec !== 'none'
                                  ? 'Video + Audio'
                                  : f.vcodec !== 'none'
                                    ? 'Video Only'
                                    : 'Audio Only'}
                              </span>
                              <span className='hidden sm:inline'>•</span>
                              <span>
                                {f.filesize
                                  ? formatBytes(f.filesize)
                                  : f.filesize_approx
                                    ? `~${formatBytes(f.filesize_approx)}`
                                    : 'Size unknown'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() =>
                            handleDownload(
                              f.format_id,
                              f.ext,
                              info.title,
                              f.filesize || f.filesize_approx,
                            )
                          }
                          disabled={downloadingId === f.format_id}
                          className={cn(
                            'flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl text-sm font-bold transition-all w-full sm:w-auto',
                            'bg-zinc-800 hover:bg-zinc-700 text-white active:scale-95 disabled:opacity-50',
                          )}
                        >
                          {downloadingId === f.format_id ? (
                            <Loader2 className='w-4 h-4 animate-spin' />
                          ) : (
                            <Download className='w-4 h-4 group-hover:translate-y-0.5 transition-transform' />
                          )}
                          <span>Download</span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* Features / Footer */}
        {!info && !loading && (
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-8 mt-12 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200'>
            {[
              {
                icon: LinkIcon,
                title: 'Universal',
                desc: 'Supports YouTube, TikTok, Twitter, Instagram, and 1000+ more sites.',
              },
              {
                icon: Video,
                title: 'High Quality',
                desc: 'Download in 4K, 1080p, or high-bitrate audio formats.',
              },
              {
                icon: Music,
                title: 'MP3 Export',
                desc: 'Easily extract high-quality audio from any video.',
              },
            ].map((feature, i) => (
              <div
                key={i}
                className='p-6 rounded-3xl bg-zinc-900/20 border border-zinc-800 hover:border-zinc-700 transition-colors'
              >
                <feature.icon className='w-6 h-6 text-purple-500 mb-4' />
                <h4 className='font-bold text-zinc-200 mb-2'>
                  {feature.title}
                </h4>
                <p className='text-sm text-zinc-500 leading-relaxed'>
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
