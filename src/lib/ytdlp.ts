import { create } from 'youtube-dl-exec';
import path from 'path';

// Explicitly define the path to the yt-dlp binary to avoid ENOENT issues in some environments
const binPath = path.join(
  process.cwd(),
  'node_modules',
  'youtube-dl-exec',
  'bin',
  'yt-dlp.exe',
);
const youtubedl = create(binPath);

export interface VideoInfo {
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

export async function getVideoInfo(url: string): Promise<VideoInfo> {
  const output = await youtubedl(url, {
    dumpSingleJson: true,
    noCheckCertificates: true,
    noWarnings: true,
    preferFreeFormats: true,
    addHeader: [
      'referer:youtube.com',
      'user-agent:Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    ],
  });

  const formats = output.formats.map((f: any) => ({
    format_id: f.format_id,
    ext: f.ext,
    resolution:
      f.resolution || (f.vcodec !== 'none' ? `${f.height}p` : 'audio only'),
    filesize: f.filesize,
    filesize_approx: f.filesize_approx,
    vcodec: f.vcodec,
    acodec: f.acodec,
    note: f.format_note || '',
  }));

  // Add virtual formats
  const hasAudio = formats.some((f: any) => f.acodec !== 'none');
  const hasVideo = formats.some((f: any) => f.vcodec !== 'none');

  if (hasVideo && hasAudio) {
    formats.unshift({
      format_id: 'best_mp4',
      ext: 'mp4',
      resolution: 'Best Quality',
      filesize: undefined,
      filesize_approx: undefined,
      vcodec: 'h264',
      acodec: 'aac',
      note: 'Best Video + Audio (MP4)',
    });
  }

  if (hasAudio) {
    formats.push({
      format_id: 'mp3',
      ext: 'mp3',
      resolution: 'audio only',
      filesize: undefined,
      filesize_approx: undefined,
      vcodec: 'none',
      acodec: 'mp3',
      note: 'Converted to MP3',
    });
  }

  return {
    id: output.id,
    title: output.title,
    thumbnail: output.thumbnail,
    duration: output.duration,
    uploader: output.uploader,
    formats: formats.filter((f: any) => f.vcodec !== 'none' || f.ext === 'mp3'),
  };
}
