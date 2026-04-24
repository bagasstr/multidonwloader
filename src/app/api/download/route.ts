import { NextResponse } from 'next/server';
import { spawn, exec } from 'child_process';
import path from 'path';
import { promisify } from 'util';

const execPromise = promisify(exec);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');
  const format = searchParams.get('format') || 'best';
  const filename = searchParams.get('filename') || 'video.mp4';
  const size = searchParams.get('size');

  if (!url) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  try {
    const binPath = path.join(
      process.cwd(),
      'node_modules',
      'youtube-dl-exec',
      'bin',
      'yt-dlp.exe',
    );

    let childProcess;

    if (format === 'best_mp4') {
      // Get direct URLs for best video and best audio
      const { stdout: videoUrl } = await execPromise(
        `"${binPath}" -f "bestvideo[ext=mp4]" --get-url "${url}"`,
      );
      const { stdout: audioUrl } = await execPromise(
        `"${binPath}" -f "bestaudio[ext=m4a]" --get-url "${url}"`,
      );

      // Merge on the fly using ffmpeg and output as fragmented MP4 to stdout
      childProcess = spawn('ffmpeg', [
        '-headers',
        'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36\r\n',
        '-i',
        videoUrl.trim(),
        '-headers',
        'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36\r\n',
        '-i',
        audioUrl.trim(),
        '-c:v',
        'copy',
        '-c:a',
        'copy',
        '-f',
        'mp4',
        '-movflags',
        'frag_keyframe+empty_moov',
        'pipe:1',
      ]);
    } else if (format === 'mp3') {
      const ytdlpArgs = [
        url,
        '-f',
        'bestaudio',
        '-o',
        '-',
        '--no-check-certificates',
        '--no-warnings',
        '--add-header',
        'referer:youtube.com',
        '--add-header',
        'user-agent:Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
      ];

      const ytdlp = spawn(binPath, ytdlpArgs);
      const ffmpeg = spawn('ffmpeg', [
        '-i',
        'pipe:0',
        '-vn',
        '-ar',
        '44100',
        '-ac',
        '2',
        '-b:a',
        '192k',
        '-f',
        'mp3',
        '-write_xing',
        '0',
        '-id3v2_version',
        '3',
        'pipe:1',
      ]);

      ytdlp.stdout.pipe(ffmpeg.stdin);
      childProcess = ffmpeg;
      ytdlp.on('error', (err) => console.error('yt-dlp error:', err));
    } else {
      const args = [
        url,
        '-f',
        format,
        '-o',
        '-',
        '--no-check-certificates',
        '--no-warnings',
        '--add-header',
        'referer:youtube.com',
        '--add-header',
        'user-agent:Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
      ];
      childProcess = spawn(binPath, args);
    }

    const stream = new ReadableStream({
      start(controller) {
        let isClosed = false;

        childProcess.stdout.on('data', (chunk) => {
          if (!isClosed) {
            try {
              controller.enqueue(chunk);
            } catch (e) {
              isClosed = true;
            }
          }
        });

        childProcess.stdout.on('end', () => {
          if (!isClosed) {
            try {
              controller.close();
            } catch (e) {}
            isClosed = true;
          }
        });

        childProcess.on('error', (err) => {
          if (!isClosed) {
            try {
              controller.error(err);
            } catch (e) {}
            isClosed = true;
          }
        });
      },
      cancel() {
        childProcess.kill();
      },
    });

    let fallbackFilename = filename
      .replace(/[^\x20-\x7E]/g, '')
      .replace(/[",;\\]/g, '_')
      .trim();

    // If the filename becomes empty or just an extension after stripping, give it a default name
    if (!fallbackFilename || fallbackFilename.startsWith('.')) {
      const ext = filename.substring(filename.lastIndexOf('.'));
      fallbackFilename = `download${ext}`;
    }

    let contentType = 'application/octet-stream';
    if (filename.endsWith('.mp4')) contentType = 'video/mp4';
    else if (filename.endsWith('.mp3')) contentType = 'audio/mpeg';
    else if (filename.endsWith('.m4a')) contentType = 'audio/mp4';
    else if (filename.endsWith('.webm')) contentType = 'video/webm';

    const encodedFilename = encodeURIComponent(filename)
      .replace(/['()]/g, escape)
      .replace(/\*/g, '%2A');

    const headers: Record<string, string> = {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${fallbackFilename}"; filename*=UTF-8''${encodedFilename}`,
    };

    if (size && format !== 'mp3' && format !== 'best_mp4') {
      headers['Content-Length'] = size;
    }

    return new Response(stream, { headers });
  } catch (error: any) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: 'Failed to start download' },
      { status: 500 },
    );
  }
}
