/* Home page orchestrates uploads using patterns from pdf-takeoff */
'use client';

import { ChangeEvent, DragEvent, useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as pdfjsLib from 'pdfjs-dist';
import { UploadCloud, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProjectStore } from '@/store/projectStore';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function HomePage() {
  const router = useRouter();
  const setPdf = useProjectStore((state) => state.setPdf);
  const resetProject = useProjectStore((state) => state.reset);
  const pdfName = useProjectStore((state) => state.pdfName);
  const pageCount = useProjectStore((state) => state.pageCount);

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      setIsProcessing(true);
      setError(null);

      try {
        const [arrayBuffer, dataUrl] = await Promise.all([
          file.arrayBuffer(),
          fileToDataUrl(file),
        ]);

        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const pages = pdf.numPages;
        pdf.destroy();

        resetProject();
        setPdf({
          name: file.name,
          dataUrl,
          arrayBuffer,
          pages,
        });

        router.push('/measure');
      } catch (uploadError) {
        console.error(uploadError);
        setError('Unable to process PDF. Ensure the file is not encrypted and try again.');
      } finally {
        setIsProcessing(false);
      }
    },
    [resetProject, setPdf, router],
  );

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    void handleFile(file);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0] ?? null;
    void handleFile(file);
  };

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-10 px-6 py-16">
      <section className="rounded-2xl border bg-white p-10 shadow-md">
        <div className="flex flex-col items-center text-center">
          <span className="rounded-full border px-4 py-1 text-sm font-medium text-muted-foreground">
            Plans → Estimate workspace
          </span>
          <h1 className="mt-4 text-4xl font-semibold text-foreground">
            Upload a blueprint PDF to begin measuring.
          </h1>
          <p className="mt-3 max-w-2xl text-base text-muted-foreground">
            This UI reuses the pdf-takeoff drag-and-drop patterns and prepares the analyzer
            back-end with calibrated sheet data.
          </p>
        </div>
        <div
          className="mt-8 flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-muted-foreground/50 bg-muted/30 p-10 text-center transition hover:border-primary/60"
          onDrop={onDrop}
          onDragOver={onDragOver}
        >
          <UploadCloud className="h-12 w-12 text-primary" />
          <div className="space-y-2">
            <p className="text-lg font-semibold text-foreground">Drag & drop a PDF blueprint</p>
            <p className="text-sm text-muted-foreground">
              or{' '}
              <label className="cursor-pointer text-primary underline">
                browse
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={onInputChange}
                />
              </label>
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            We automatically convert pages to canvases using pdf2image inside the analyzer service.
          </p>
        </div>
        {isProcessing && (
          <div className="mt-4 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700">
            Processing PDF…
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
      </section>

      {pdfName && (
        <section className="rounded-2xl border bg-background p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <FileText className="h-10 w-10 text-primary" />
              <div>
                <h2 className="text-xl font-semibold text-foreground">{pdfName}</h2>
                <p className="text-sm text-muted-foreground">
                  {pageCount} sheet{pageCount === 1 ? '' : 's'} ready for measurement
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => router.push('/measure')}>
                Continue measuring
              </Button>
              <Button variant="destructive" onClick={() => resetProject()}>
                Reset
              </Button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
