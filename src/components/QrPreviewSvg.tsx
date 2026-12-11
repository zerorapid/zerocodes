import { useId, useMemo } from "react";
import {
  createQrMatrix,
  isFinderModule,
  isLogoExclusionZone,
} from "@/src/lib/qrUtils";
import type { QRErrorCorrection, QRShapeStyle } from "@/src/lib/storage/types";

interface QrPreviewSvgProps {
  payload: string;
  color?: string;
  backgroundColor?: string;
  shape?: QRShapeStyle;
  logoDataUrl?: string | null;
  fillImageDataUrl?: string | null;
  errorCorrection?: QRErrorCorrection;
  size?: number;
  className?: string;
}

export function QrPreviewSvg({
  payload,
  color = "#1D1D1F",
  backgroundColor = "#FFFFFF",
  shape = "classic",
  logoDataUrl = null,
  fillImageDataUrl = null,
  errorCorrection = "M",
  size = 240,
  className = "",
}: QrPreviewSvgProps) {
  const clipId = useId();
  const maskId = useId();

  const rendered = useMemo(() => {
    const matrix = createQrMatrix(payload, {
      color,
      backgroundColor,
      shape,
      logoDataUrl,
      fillImageDataUrl,
      errorCorrection,
    });
    if (!matrix) return null;

    const { count, data } = matrix;
    const hasLogo = Boolean(logoDataUrl);

    if (shape === "classic") {
      const parts: string[] = [];
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (!data[r * count + c]) continue;
          if (isLogoExclusionZone(r, c, count, hasLogo)) continue;
          parts.push(`M${c},${r}h1v1h-1z`);
        }
      }
      return { count, classicPath: parts.join(""), nodes: null };
    }

    const nodes: { key: string; r: number; c: number; isFinder: boolean }[] = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (!data[r * count + c]) continue;
        if (isLogoExclusionZone(r, c, count, hasLogo)) continue;
        nodes.push({
          key: `${r}-${c}`,
          r,
          c,
          isFinder: isFinderModule(r, c, count),
        });
      }
    }

    return { count, classicPath: null, nodes };
  }, [
    payload,
    color,
    backgroundColor,
    shape,
    logoDataUrl,
    fillImageDataUrl,
    errorCorrection,
  ]);

  if (!rendered) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D2D2D7] bg-[#FAFAFC] text-center px-6 ${className}`}
      >
        <p className="text-sm font-medium text-[#1D1D1F]">Ready to generate</p>
        <p className="mt-1 text-xs text-[#6E6E73]">
          Enter a link, text, Wi-Fi, or contact to preview your permanent QR code.
        </p>
      </div>
    );
  }

  const quietZone = 2;
  const viewBoxSize = rendered.count + quietZone * 2;

  const badgeSize = rendered.count * 0.26;
  const badgePos = (rendered.count - badgeSize) / 2;
  const pad = badgeSize * 0.14;
  const imgSize = badgeSize - pad * 2;
  const imgPos = badgePos + pad;
  const badgeRadius = badgeSize * 0.22;

  const renderModules = (fillColor: string) => {
    if (rendered.classicPath !== null) {
      return <path d={rendered.classicPath} fill={fillColor} />;
    }
    return rendered.nodes?.map((node) => {
      if (shape === "pixel") {
        return (
          <rect
            key={node.key}
            x={node.c + 0.11}
            y={node.r + 0.11}
            width={0.78}
            height={0.78}
            fill={fillColor}
          />
        );
      }
      if (shape === "dotted") {
        return (
          <circle
            key={node.key}
            cx={node.c + 0.5}
            cy={node.r + 0.5}
            r={node.isFinder ? 0.45 : 0.41}
            fill={fillColor}
          />
        );
      }
      return (
        <rect
          key={node.key}
          x={node.c + 0.05}
          y={node.r + 0.05}
          width={0.9}
          height={0.9}
          rx={0.28}
          fill={fillColor}
        />
      );
    });
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      role="img"
      aria-label="Generated QR code"
      className={`rounded-xl ${className}`}
      shapeRendering={
        shape === "classic" || shape === "pixel"
          ? "crispEdges"
          : "geometricPrecision"
      }
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill={backgroundColor} />

      <g transform={`translate(${quietZone}, ${quietZone})`}>
        {fillImageDataUrl ? (
          <>
            <defs>
              <mask id={maskId}>
                <rect width={rendered.count} height={rendered.count} fill="#000000" />
                {renderModules("#FFFFFF")}
              </mask>
            </defs>
            <image
              href={fillImageDataUrl}
              x={0}
              y={0}
              width={rendered.count}
              height={rendered.count}
              preserveAspectRatio="xMidYMid slice"
              mask={`url(#${maskId})`}
            />
          </>
        ) : (
          renderModules(color)
        )}

        {logoDataUrl && (
          <g>
            <defs>
              <clipPath id={clipId}>
                <rect
                  x={imgPos}
                  y={imgPos}
                  width={imgSize}
                  height={imgSize}
                  rx={badgeRadius * 0.7}
                />
              </clipPath>
            </defs>
            <rect
              x={badgePos}
              y={badgePos}
              width={badgeSize}
              height={badgeSize}
              rx={badgeRadius}
              fill={backgroundColor}
            />
            <image
              href={logoDataUrl}
              x={imgPos}
              y={imgPos}
              width={imgSize}
              height={imgSize}
              preserveAspectRatio="xMidYMid meet"
              clipPath={`url(#${clipId})`}
            />
          </g>
        )}
      </g>
    </svg>
  );
}
