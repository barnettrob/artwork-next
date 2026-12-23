'use client';
import Link from 'next/link';
import Image from "next/image";
import { preload } from "react-dom";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import BackToTop from '../icons/BackToTop';
import { MotionMediaContentShort, SingleMotionMediaPieceContent, VisualDevelopmentItem } from '@/interfaces/Content';
import { getNextAndPreviousSlugs } from '../../lib/motionMediaPagination';
import Chevron from '../icons/Chevron';
import { optimizeContentfulImageUrl } from '../../lib/contentfulImage';
import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";

const getRichTextValues = (value: unknown): string[] => {
    if (Array.isArray(value)) {
        return value.flatMap(getRichTextValues);
    }

    if (typeof value !== "object" || value === null) {
        return [];
    }

    const node = value as { value?: unknown; content?: unknown };
    return [
        ...(typeof node.value === "string" ? [node.value] : []),
        ...getRichTextValues(node.content),
    ];
};

const getEmbeddedVideoDimensions = (embedCode: string) => {
    const iframeTag = embedCode.match(/<iframe\b[^>]*>/i)?.[0];
    const widthValue = iframeTag?.match(/\bwidth=["'](\d+(?:\.\d+)?)["']/i)?.[1];
    const heightValue = iframeTag?.match(/\bheight=["'](\d+(?:\.\d+)?)["']/i)?.[1];
    const width = Number(widthValue);
    const height = Number(heightValue);

    return width > 0 && height > 0 ? { width, height } : null;
};

interface SingleMotionMediaPieceProps {
    content: SingleMotionMediaPieceContent;
    allContent: MotionMediaContentShort[];
    slug: string;
}

const SingleMotionMediaPiece = ( props: SingleMotionMediaPieceProps) => {
    const motionMediaContainerRef = useRef<HTMLDivElement>(null);
    const motionMediaPiece = props.content;
    const allContent = props.allContent;
    const slug = props.slug;
    
    // Pagination logic for next and previous pieces.
    const previousAndNextSlugs = getNextAndPreviousSlugs(allContent, slug);
    const hasPreviousPiece = previousAndNextSlugs.prev.slug !== "" && previousAndNextSlugs.prev.title !== "";
    const hasNextPiece = previousAndNextSlugs.next.slug !== "" && previousAndNextSlugs.next.title !== "";
    const hasBothPieces = hasPreviousPiece && hasNextPiece;

    const motionMediaDescription = "description" in motionMediaPiece ? motionMediaPiece.description : null;
    const motionMediaDescriptionJson = motionMediaDescription !== null && typeof motionMediaDescription === "object" && "json" in motionMediaDescription ? (motionMediaDescription.json as any) : {};
    const visualDevelopmentDescriptionJson = motionMediaPiece.visualDevelopmentDescription?.json;
    const visualDevelopmentItems = motionMediaPiece.visualDevelopmentCollection?.items ?? [];
    const hasVisualDevelopmentDescription = getRichTextValues(visualDevelopmentDescriptionJson)
        .some((text) => text.trim() !== "");
    const hasVisualDevelopmentContent = visualDevelopmentItems.length > 0 || hasVisualDevelopmentDescription;
    let embeddedVideoCode = "";
    if ("embeddedMotionMediaVideo" in motionMediaPiece && motionMediaPiece.embeddedMotionMediaVideo && "json" in motionMediaPiece.embeddedMotionMediaVideo && "content" in motionMediaPiece.embeddedMotionMediaVideo.json && Array.isArray(motionMediaPiece.embeddedMotionMediaVideo.json.content) && motionMediaPiece.embeddedMotionMediaVideo.json.content.length > 0) {
        const firstContent = motionMediaPiece.embeddedMotionMediaVideo.json.content[0];
        if ("content" in firstContent && Array.isArray(firstContent.content) && firstContent.content.length > 0) { 
            if ("value" in firstContent.content[0]) {
            embeddedVideoCode = firstContent.content[0].value;
            }
        }
    }

    const posterAttr = "motionMediaVideoImage" in motionMediaPiece && motionMediaPiece.motionMediaVideoImage !== null
        ? optimizeContentfulImageUrl(motionMediaPiece.motionMediaVideoImage.url, 1920, motionMediaPiece.motionMediaVideoImage.width)
        : "/video_poster_default.png";
    const embeddedVideoDimensions = getEmbeddedVideoDimensions(embeddedVideoCode);
    const isPortraitEmbed = embeddedVideoDimensions !== null &&
        embeddedVideoDimensions.width < embeddedVideoDimensions.height;
    const isSquareEmbed = embeddedVideoDimensions !== null &&
        embeddedVideoDimensions.width === embeddedVideoDimensions.height;
    const embeddedVideoStyle: CSSProperties & { "--primary-embed-max-width"?: string } = {};
    embeddedVideoStyle["--primary-embed-max-width"] = isPortraitEmbed && embeddedVideoDimensions
        ? `${(embeddedVideoDimensions.width / embeddedVideoDimensions.height) * 55}dvh`
        : isSquareEmbed
            ? "80dvh"
        : "75vw";
    if (embeddedVideoDimensions) {
        embeddedVideoStyle.aspectRatio = `${embeddedVideoDimensions.width} / ${embeddedVideoDimensions.height}`;
    }
    const isPortraitMotionVideo = embeddedVideoCode === "" &&
        (motionMediaPiece.motionMedia?.width ?? 0) < (motionMediaPiece.motionMedia?.height ?? 0);
    if (embeddedVideoCode === "") {
        // The primary video's poster is the main above-the-fold image on this page.
        preload(posterAttr, { as: "image", fetchPriority: "high" });
    }

    useEffect(() => {
        const container = motionMediaContainerRef.current;
        if (!container || typeof IntersectionObserver === "undefined") {
            return;
        }

        const videos = container.querySelectorAll<HTMLVideoElement>(".single-motion-media__scroll-video");
        const visibleVideos = new Set<HTMLVideoElement>();
        const playVisibleVideo = (video: HTMLVideoElement, retryAfterAbort = true) => {
            if (!video.paused || document.visibilityState !== "visible") {
                return;
            }

            video.muted = true;
            void video.play().catch((error: unknown) => {
                if (error instanceof DOMException && error.name === "AbortError") {
                    if (retryAfterAbort && visibleVideos.has(video)) {
                        window.setTimeout(() => {
                            if (visibleVideos.has(video) && video.paused) {
                                playVisibleVideo(video, false);
                            }
                        }, 0);
                    }
                    return;
                }
                console.error("Unable to autoplay a visible video.", error);
            });
        };
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!(entry.target instanceof HTMLVideoElement)) {
                    return;
                }

                const video = entry.target;
                if (entry.isIntersecting) {
                    if (entry.intersectionRatio >= 0.25) {
                        visibleVideos.add(video);
                        playVisibleVideo(video);
                    } else if (!visibleVideos.has(video)) {
                        video.pause();
                    }
                } else {
                    visibleVideos.delete(video);
                    video.pause();
                }
            });
        }, { threshold: [0, 0.25] });

        const resumeVisibleVideos = () => {
            if (document.visibilityState !== "visible") {
                visibleVideos.forEach((video) => video.pause());
                return;
            }

            videos.forEach((video) => {
                const bounds = video.getBoundingClientRect();
                const visibleWidth = Math.max(
                    0,
                    Math.min(bounds.right, window.innerWidth) - Math.max(bounds.left, 0)
                );
                const visibleHeight = Math.max(
                    0,
                    Math.min(bounds.bottom, window.innerHeight) - Math.max(bounds.top, 0)
                );
                const visibleRatio = bounds.width > 0 && bounds.height > 0
                    ? (visibleWidth * visibleHeight) / (bounds.width * bounds.height)
                    : 0;
                if (visibleRatio >= 0.25 || (visibleVideos.has(video) && visibleRatio > 0)) {
                    visibleVideos.add(video);
                    playVisibleVideo(video);
                } else {
                    visibleVideos.delete(video);
                    video.pause();
                }
            });
        };

        // Visual development videos render with preload="metadata" so they don't compete
        // with the primary video on page load; start buffering each one fully when it
        // gets within about 1.5 screens of the viewport.
        const preloadObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting || !(entry.target instanceof HTMLVideoElement)) {
                    return;
                }

                const video = entry.target;
                preloadObserver.unobserve(video);
                if (video.preload !== "auto") {
                    video.preload = "auto";
                }
            });
        }, { rootMargin: "150% 0px" });

        videos.forEach((video) => {
            preloadObserver.observe(video);
            observer.observe(video);
        });
        document.addEventListener("visibilitychange", resumeVisibleVideos);
        window.addEventListener("pageshow", resumeVisibleVideos);
        return () => {
            observer.disconnect();
            preloadObserver.disconnect();
            document.removeEventListener("visibilitychange", resumeVisibleVideos);
            window.removeEventListener("pageshow", resumeVisibleVideos);
            visibleVideos.clear();
            videos.forEach((video) => video.pause());
        };
    }, []);

    return (
        <div ref={motionMediaContainerRef} className="w-full mx-auto p-4 md:px-16 single-motion-media">
            <h1 className="text-center text-gray-300 mb-4">
                {motionMediaPiece?.title}
            </h1>
            {Object.keys(motionMediaDescriptionJson).length > 0 && (
                <div className="rich-text-description text-lg font-extralight text-gray-300 leading-relaxed">
                    {documentToReactComponents(motionMediaDescriptionJson)}
                </div>
            )}
            <div className="w-full mb-6">
                {embeddedVideoCode === "" ? (
                    <video className={`single-motion-media__scroll-video single-motion-media__primary-video block h-auto w-full${isPortraitMotionVideo ? " single-motion-media__primary-video--portrait" : ""}`} poster={posterAttr} controls autoPlay loop muted playsInline preload="auto">
                        <source src={motionMediaPiece?.motionMedia?.url} type="video/mp4" />
                        Your browser does not support the video tag.
                    </video>
                ) : (
                    <div 
                        className="video-container single-motion-media__primary-embed"
                        style={embeddedVideoStyle}
                        dangerouslySetInnerHTML={{__html: embeddedVideoCode}}
                        suppressHydrationWarning={true}
                    ></div>
                )}
            </div>
            {hasVisualDevelopmentContent && (
                <h2 className="text-center text-gray-300 mt-12 mb-2">Visual Development</h2>
            )}
            <div className="w-full mb-6">
                {hasVisualDevelopmentDescription && visualDevelopmentDescriptionJson && (
                    <div className="rich-text-description text-lg font-extralight text-gray-300 leading-relaxed mb-6">
                        {documentToReactComponents(visualDevelopmentDescriptionJson)}
                    </div>
                )}
            </div>
            <div className="space-y-10">
                {visualDevelopmentItems.map((item: VisualDevelopmentItem, index: number) => {
                    const mediaItems = item.mediaManyCollection?.items ?? [];
                    const embeddedMediaAssets = item.embeddedMedia?.links?.assets?.block ?? [];
                    const allMediaItems = [
                        ...mediaItems,
                        ...embeddedMediaAssets.filter((asset) =>
                            asset.url && !mediaItems.some((media) => media.url === asset.url)
                        ),
                    ];
                    const embeddedMediaCode = getRichTextValues(item.embeddedMedia?.json?.content).join("");
                    const embeddedMediaDimensions = getEmbeddedVideoDimensions(embeddedMediaCode);
                    const isPortraitEmbeddedMedia = embeddedMediaDimensions !== null &&
                        embeddedMediaDimensions.width < embeddedMediaDimensions.height;
                    const embeddedMediaStyle: CSSProperties & { "--visual-development-embed-max-width"?: string } = {};
                    if (embeddedMediaDimensions) {
                        embeddedMediaStyle.aspectRatio =
                            `${embeddedMediaDimensions.width} / ${embeddedMediaDimensions.height}`;
                        if (isPortraitEmbeddedMedia) {
                            embeddedMediaStyle["--visual-development-embed-max-width"] =
                                `${(embeddedMediaDimensions.width / embeddedMediaDimensions.height) * 55}dvh`;
                        }
                    }
                    const descriptionJson = item.description?.json;
                    const descriptionHasText = getRichTextValues(descriptionJson).some((text) => text.trim() !== "");
                    const oppositeMedia = item.oppositeMedia ?? "Description";
                    const showDescription = oppositeMedia === "Description" && descriptionHasText;
                    const mediaToRenderWithUrl = allMediaItems.filter((media) => typeof media.url === "string" && media.url !== "");
                    const mediaPosition = item.mediaPosition ?? "Media Top";
                    const layoutClass = mediaPosition === "Media Left"
                        ? "flex flex-col md:flex-row"
                        : mediaPosition === "Media Right"
                            ? "flex flex-col md:flex-row-reverse"
                            : mediaPosition === "Media Bottom"
                                ? "flex flex-col-reverse"
                                : "flex flex-col";
                    const isHorizontal = showDescription && (mediaPosition === "Media Left" || mediaPosition === "Media Right");
                    const columnWidthClass = isHorizontal ? "w-full md:w-1/2" : "w-full";
                    const sideBySideMedia = mediaPosition === "Media Left" && mediaToRenderWithUrl.length === 2;
                    const mediaColumn = mediaToRenderWithUrl.length > 0 || embeddedMediaCode ? (
                        <div className={`${columnWidthClass} space-y-6`}>
                            {mediaToRenderWithUrl.length > 0 && (
                                <div className={sideBySideMedia ? "grid grid-cols-1 gap-6 lg:grid-cols-2" : "space-y-6"}>
                                    {mediaToRenderWithUrl.map((media, mediaIndex) => {
                                        const mediaUrl = media.url!;
                                        const isVideo = media.contentType?.toLowerCase().startsWith("video/") ||
                                            /\.(mp4|m4v|mov|webm|ogg)(?:[?#]|$)/i.test(mediaUrl);
                                        const isPortraitMedia = (media.width ?? 0) < (media.height ?? 0);

                                        return isVideo ? (
                                            <video
                                                key={`${mediaUrl}-${mediaIndex}`}
                                                className={`single-motion-media__scroll-video w-full rounded-lg${isPortraitMedia ? " single-motion-media__visual-development-video--portrait" : ""}`}
                                                poster={item.vdMotionMediaVideoImage?.url
                                                    ? optimizeContentfulImageUrl(item.vdMotionMediaVideoImage.url, 1600, item.vdMotionMediaVideoImage.width)
                                                    : "/video_poster_default.png"}
                                                preload="metadata"
                                                loop
                                                muted
                                                playsInline
                                                tabIndex={0}
                                                onClick={(event) => {
                                                    event.currentTarget.controls = true;
                                                }}
                                                onFocus={(event) => {
                                                    event.currentTarget.controls = true;
                                                }}
                                                onPointerEnter={(event) => {
                                                    if (event.pointerType === "mouse") {
                                                        event.currentTarget.controls = true;
                                                    }
                                                }}
                                            >
                                                <source src={mediaUrl} type={media.contentType ?? undefined} />
                                                Your browser does not support the video tag.
                                            </video>
                                        ) : (
                                            <Image
                                                key={`${mediaUrl}-${mediaIndex}`}
                                                alt={media.title ?? item.title ?? ""}
                                                src={mediaUrl}
                                                width={media.width || 1200}
                                                height={media.height || 800}
                                                sizes="(max-width: 768px) 100vw, 50vw"
                                                className={`h-auto w-full rounded-lg ${sideBySideMedia ? "lg:max-h-[60vh] lg:object-contain" : ""}`}
                                            />
                                        );
                                    })}
                                </div>
                            )}
                            {embeddedMediaCode && (
                                <div
                                    className={`video-container single-motion-media__visual-development-embed${isPortraitEmbeddedMedia ? " single-motion-media__visual-development-embed--portrait" : ""}`}
                                    style={embeddedMediaStyle}
                                    dangerouslySetInnerHTML={{ __html: embeddedMediaCode }}
                                    suppressHydrationWarning
                                />
                            )}
                        </div>
                    ) : null;

                    return (
                        <section className={`${layoutClass} items-center gap-6`} key={index}>
                            {mediaColumn}
                            {showDescription && (
                                <div className={`rich-text-description ${columnWidthClass} text-lg font-extralight text-gray-300 leading-relaxed`}>
                                    {documentToReactComponents(descriptionJson)}
                                </div>
                            )}
                        </section>
                    );
                })}
            </div>
            <div className="flex justify-between gap-4 my-10">
                {hasPreviousPiece && (
                    <Link
                        href={`/${previousAndNextSlugs.prev.slug}`}
                        className={`group pagination-link flex min-w-0 items-center gap-2 ${hasBothPieces ? "flex-1" : "max-w-full"}`}
                    >
                        <span className="shrink-0">
                            <Chevron direction="left" />
                        </span>
                        <div className="min-w-0">
                            <span className="block text-xs text-gray-400">Previous</span>
                                        <span className="menu-link menu-link--text pagination-title inline-block max-w-full text-gray-100">
                                <span className="block max-w-full truncate">
                                    {previousAndNextSlugs.prev.title}
                                </span>
                            </span>
                        </div>
                    </Link>
                )}
                {hasNextPiece && (
                    <Link
                        href={`/${previousAndNextSlugs.next.slug}`}
                        className={`group pagination-link ml-auto flex min-w-0 items-center justify-end gap-2 text-right ${hasBothPieces ? "flex-1" : "max-w-full"}`}
                    >
                        <div className="min-w-0">
                            <span className="block text-xs text-gray-400">Next</span>
                            <span className="menu-link menu-link--text pagination-title inline-block max-w-full text-gray-100">
                                <span className="block max-w-full truncate">
                                    {previousAndNextSlugs.next.title}
                                </span>
                            </span>
                        </div>
                        <span className="shrink-0">
                            <Chevron direction="right" />
                        </span>
                    </Link>
                )}
            </div>
            <BackToTop />
        </div>
      )
}

export default SingleMotionMediaPiece