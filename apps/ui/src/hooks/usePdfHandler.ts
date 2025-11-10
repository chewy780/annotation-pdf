import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { CanvasPoint } from '@/types/api';

// PDF rendering hook derived from elstruck/pdf-takeoff, adapted for centralized state management.
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

type AnnotationPath = {
  points: CanvasPoint[];
  stroke: string;
  closePath?: boolean;
  label?: string;
};

export const usePdfHandler = () => {
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const annotationCanvasRef = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [scale, setScale] = useState(1);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const loadPdf = useCallback(async (arrayBuffer: ArrayBuffer) => {
    const typedArray = new Uint8Array(arrayBuffer);
    const loadedPdf = await pdfjsLib.getDocument(typedArray).promise;
    setPdf(loadedPdf);
    setCurrentPage(1);
    setPageCount(loadedPdf.numPages);
  }, []);

  const renderPdfPage = useCallback(
    async (pageNumber?: number) => {
      if (!pdf || !pdfCanvasRef.current) return;

      const page = await pdf.getPage(pageNumber ?? currentPage);
      const canvas = pdfCanvasRef.current;
      const context = canvas.getContext('2d');
      if (!context) return;

      const viewport = page.getViewport({ scale });
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      if (annotationCanvasRef.current) {
        annotationCanvasRef.current.width = viewport.width;
        annotationCanvasRef.current.height = viewport.height;
        setCanvasSize({ width: viewport.width, height: viewport.height });
      }

      context.clearRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: context, viewport }).promise;
    },
    [pdf, currentPage, scale],
  );

  const clearAnnotations = useCallback(() => {
    if (!annotationCanvasRef.current) return;
    const ctx = annotationCanvasRef.current.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvasSize.width, canvasSize.height);
  }, [canvasSize]);

  const drawAnnotations = useCallback(
    (paths: AnnotationPath[]) => {
      if (!annotationCanvasRef.current) return;
      const ctx = annotationCanvasRef.current.getContext('2d');
      if (!ctx) return;

      clearAnnotations();

      paths.forEach((path) => {
        if (path.points.length === 0) return;
        ctx.beginPath();
        ctx.moveTo(path.points[0].x, path.points[0].y);
        for (let i = 1; i < path.points.length; i += 1) {
          ctx.lineTo(path.points[i].x, path.points[i].y);
        }
        if (path.closePath) {
          ctx.closePath();
        }
        ctx.strokeStyle = path.stroke;
        ctx.lineWidth = 2;
        ctx.stroke();

        if (path.label) {
          const centerX =
            path.points.reduce((sum, point) => sum + point.x, 0) / path.points.length;
          const centerY =
            path.points.reduce((sum, point) => sum + point.y, 0) / path.points.length;
          ctx.font = '12px sans-serif';
          ctx.fillStyle = path.stroke;
          ctx.fillText(path.label, centerX, centerY);
        }
      });
    },
    [clearAnnotations],
  );

  const getCanvasPoint = useCallback(
    (event: MouseEvent | React.MouseEvent<HTMLCanvasElement, MouseEvent>): CanvasPoint | null => {
      if (!annotationCanvasRef.current) return null;
      const rect = annotationCanvasRef.current.getBoundingClientRect();
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
    },
    [],
  );

  useEffect(() => {
    if (pdf) {
      renderPdfPage();
    }
  }, [pdf, renderPdfPage]);

  return {
    pdfCanvasRef,
    annotationCanvasRef,
    pdf,
    pageCount,
    currentPage,
    setCurrentPage,
    scale,
    setScale,
    canvasSize,
    loadPdf,
    renderPdfPage,
    drawAnnotations,
    clearAnnotations,
    getCanvasPoint,
  };
};