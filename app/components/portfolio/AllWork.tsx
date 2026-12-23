'use client'
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from "next/image";
import { preload } from "react-dom";
import BackToTop from '../icons/BackToTop';
import ImageOverlay from './ImageOverlay';
import { optimizeContentfulImageUrl } from '@/app/lib/contentfulImage';

// The first few items are rendered so they start loading straight from the
// server HTML, without waiting for hydration and the IntersectionObserver.
const PRIORITY_ITEM_COUNT = 3;

interface PortfolioImages {
    url: string;
    width: number;
    height: number;
}

interface PortfolioImagesProps {
    images: PortfolioImages[];
    layout?: "grid" | "masonry";
}

const prepareFramerateEmbedForScroll = (embedCode: string, loadImmediately = false) => embedCode.replace(
    /(<iframe\b[^>]*?)\s+src=(["'])([^"']+)\2([^>]*>)/gi,
    (iframeTag, iframeStart: string, quote: string, source: string, iframeEnd: string) => {
        const decodedSource = source.replace(/&amp;/g, "&");
        if (!/^https?:\/\/(?:www\.)?framerate\.tv\/embed\//i.test(decodedSource)) {
            return iframeTag;
        }

        const embedUrl = new URL(decodedSource);
        if (
            !["framerate.tv", "www.framerate.tv"].includes(embedUrl.hostname) ||
            !embedUrl.pathname.startsWith("/embed/")
        ) {
            return iframeTag;
        }

        embedUrl.searchParams.set("autoplay", "1");
        embedUrl.searchParams.set("loop", "1");
        embedUrl.searchParams.set("muted", "1");
        const lazySource = embedUrl.toString().replace(/&/g, "&amp;");
        // Priority embeds keep a real src so the browser loads them during HTML parsing;
        // the data attribute still lets the scroll observers unload/reload them later.
        const eagerSource = loadImmediately ? ` src=${quote}${lazySource}${quote}` : "";
        return `${iframeStart}${eagerSource} data-scroll-play-src=${quote}${lazySource}${quote}${iframeEnd}`;
    }
);

const getEmbeddedVideoDimensions = (embedCode: string) => {
    const iframeTag = embedCode.match(/<iframe\b[^>]*>/i)?.[0];
    const widthValue = iframeTag?.match(/\bwidth=["'](\d+(?:\.\d+)?)["']/i)?.[1];
    const heightValue = iframeTag?.match(/\bheight=["'](\d+(?:\.\d+)?)["']/i)?.[1];
    const width = Number(widthValue);
    const height = Number(heightValue);

    return width > 0 && height > 0 ? { width, height } : null;
};

const AllWork = (props: PortfolioImagesProps) => {
    const artworkGridRef = useRef<HTMLDivElement>(null);
    const postImageDefault = {
        height: 0,
        url: "",
        width: 0
    }
    const [overlayImage, setOverlayImage] = useState<PortfolioImages | string>(postImageDefault);
    const [overlayType, setOverlayType] = useState("");
    const [showOverlay, setShowOverlay] = useState(false);
    const [showModalVal, setShowModalVal] = useState("true");
    const images = props.images;
    const layout = props.layout ?? "grid";
    const innerWidth = typeof window !== "undefined" ? window.innerWidth : 0;

    useEffect(() => {
        if (innerWidth <= 768) {
            setShowModalVal("false");
        }
    }, []);

    useEffect(() => {
        const artworkGrid = artworkGridRef.current;
        if (!artworkGrid || typeof IntersectionObserver === "undefined") {
            return;
        }

        const videos = new Set<HTMLVideoElement>();
        const embeds = new Set<HTMLIFrameElement>();
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.target instanceof HTMLVideoElement) {
                    if (entry.isIntersecting) {
                        entry.target.muted = true;
                        void entry.target.play().catch((error: unknown) => {
                            if (error instanceof DOMException && error.name === "AbortError") {
                                return;
                            }
                            console.error("Unable to autoplay a visible artwork video.", error);
                        });
                    } else {
                        entry.target.pause();
                    }
                }
            });
        });
        // Start buffering videos about one screen before they scroll into view so
        // they are ready to play when they appear (they render with preload="none").
        const videoPreloadObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting || !(entry.target instanceof HTMLVideoElement)) {
                    return;
                }

                const video = entry.target;
                videoPreloadObserver.unobserve(video);
                if (video.preload === "auto") {
                    return;
                }
                video.preload = "auto";
                if (
                    video.paused &&
                    video.readyState === HTMLMediaElement.HAVE_NOTHING &&
                    video.networkState !== HTMLMediaElement.NETWORK_LOADING
                ) {
                    video.load();
                }
            });
        }, { rootMargin: "100% 0px" });
        const embedPreloadObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting || !(entry.target instanceof HTMLIFrameElement)) {
                    return;
                }

                const source = entry.target.dataset.scrollPlaySrc;
                if (source && entry.target.getAttribute("src") !== source) {
                    entry.target.loading = "eager";
                    entry.target.setAttribute("src", source);
                }
            });
        }, { rootMargin: "600px 0px" });
        const embedUnloadObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting && entry.target instanceof HTMLIFrameElement) {
                    entry.target.removeAttribute("src");
                }
            });
        }, { rootMargin: "800px 0px" });

        const observeMedia = () => {
            artworkGrid.querySelectorAll<HTMLVideoElement>(".artwork-scroll-video").forEach((video) => {
                if (!videos.has(video)) {
                    videos.add(video);
                    videoPreloadObserver.observe(video);
                    observer.observe(video);
                }
            });
            artworkGrid.querySelectorAll<HTMLIFrameElement>("iframe[data-scroll-play-src]").forEach((embed) => {
                if (!embeds.has(embed)) {
                    embeds.add(embed);
                    embedPreloadObserver.observe(embed);
                    embedUnloadObserver.observe(embed);
                }
            });
        };
        observeMedia();

        const mutationObserver = new MutationObserver(observeMedia);
        mutationObserver.observe(artworkGrid, { childList: true, subtree: true });

        return () => {
            observer.disconnect();
            videoPreloadObserver.disconnect();
            embedPreloadObserver.disconnect();
            embedUnloadObserver.disconnect();
            mutationObserver.disconnect();
            videos.forEach((video) => video.pause());
            embeds.forEach((embed) => embed.removeAttribute("src"));
        };
    }, []);


    const handleOverlayImage = (e: React.MouseEvent<HTMLAnchorElement, MouseEvent>, post: any) => {
        e.preventDefault();

        let embeddedVideoCode = "";
        let embeddedVideo = post.embeddedVideo;
        if (embeddedVideo !== null && "json" in embeddedVideo && "content" in embeddedVideo.json && Array.isArray(embeddedVideo.json.content) && embeddedVideo.json.content.length > 0) {
            const firstContent = embeddedVideo.json.content[0];
            if ("content" in firstContent && Array.isArray(firstContent.content) && firstContent.content.length > 0) {
                    if ("value" in firstContent.content[0]) {
                    embeddedVideoCode = firstContent.content[0].value;
                    }
            }
        }
    
        if (embeddedVideoCode !== "" && typeof embeddedVideoCode === "string") {
            setOverlayImage(embeddedVideoCode);
            setOverlayType("embeddedVideo");
        }
        else if (typeof post === "object") {
            const overlayImageAttributes = {
                url: post.artworkImage.url,
                width: post.artworkImage.width,
                height: post.artworkImage.height
            }
            setOverlayImage(overlayImageAttributes);
            setOverlayType("image");
        }
        setShowOverlay(true);
    }

    const handleOverlayControl = (data: boolean) => {
        setShowOverlay(data);
    }
    
    return (
        <div
            ref={artworkGridRef}
            className={layout === "masonry" ? "artwork-masonry-grid" : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4"}
        >
            {images.map((post: any, index: number) => {
                const isPriorityItem = index < PRIORITY_ITEM_COUNT;
                let embeddedVideoCode = "";
                let embeddedVideo = post.embeddedVideo;

                if (embeddedVideo !== null && "json" in embeddedVideo && "content" in embeddedVideo.json && Array.isArray(embeddedVideo.json.content) && embeddedVideo.json.content.length > 0) {
                    const firstContent = embeddedVideo.json.content[0];
                    if ("content" in firstContent && Array.isArray(firstContent.content) && firstContent.content.length > 0) {
                        if ("value" in firstContent.content[0]) {
                            embeddedVideoCode = firstContent.content[0].value;
                        }
                    }
                }
                let url = post.artworkImage !== null ? post.artworkImage.url : "";
                url = url.replace(/^https?:\/\//, '');
                let title = post.title !== null ? post.title : "";

                const urlArray = url.split("/");
                const isVideo = urlArray[0] === "videos.ctfassets.net" ? true : false;
                const artworkDimensions = post.artworkImage;
                const artworkAspectRatio = artworkDimensions?.width > 0 && artworkDimensions?.height > 0
                    ? `${artworkDimensions.width} / ${artworkDimensions.height}`
                    : "1 / 1";
                const embeddedVideoDimensions = getEmbeddedVideoDimensions(embeddedVideoCode);
                const isPortraitVideo = layout === "masonry" && (
                    (isVideo && artworkDimensions?.height > artworkDimensions?.width) ||
                    (!isVideo && embeddedVideoDimensions !== null && embeddedVideoDimensions.height > embeddedVideoDimensions.width)
                );
                let artwork = <></>
                if (isVideo) {
                    const posterAttr = "videoImage" in post && post.videoImage !== null
                        ? optimizeContentfulImageUrl(post.videoImage.url, 1080, post.videoImage.width)
                        : "/video_poster_default.png";
                    if (index === 0) {
                        // The first poster is usually the largest thing above the fold.
                        preload(posterAttr, { as: "image", fetchPriority: "high" });
                    }
                    artwork = (
                        <div className="video-container" style={layout === "masonry" ? { aspectRatio: artworkAspectRatio } : undefined}>
                            <video
                                className="artwork-scroll-video"
                                width="100%"
                                height="100%"
                                poster={posterAttr}
                                loop
                                muted
                                playsInline
                                autoPlay={isPriorityItem}
                                preload={isPriorityItem ? "auto" : "none"}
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
                                <source src={post.artworkImage.url} type="video/mp4" />
                                Your browser does not support the video tag.
                            </video>
                        </div>
                    );
                }
                else if(embeddedVideoCode !== "") {
                    const embeddedAspectRatio = embeddedVideoDimensions
                        ? `${embeddedVideoDimensions.width} / ${embeddedVideoDimensions.height}`
                        : "1 / 1";
                    const embeddedWidth = embeddedVideoDimensions && embeddedVideoDimensions.width < embeddedVideoDimensions.height
                        ? `${(embeddedVideoDimensions.width / embeddedVideoDimensions.height) * 100}%`
                        : "100%";
                    artwork = <div
                        className="video-container artwork-scroll-embed"
                        style={layout === "masonry" ? { aspectRatio: embeddedAspectRatio } : undefined}
                    >
                        <div
                            className="artwork-scroll-embed__player"
                            style={{ aspectRatio: embeddedAspectRatio, width: layout === "masonry" ? "100%" : embeddedWidth }}
                            dangerouslySetInnerHTML={{ __html: prepareFramerateEmbedForScroll(embeddedVideoCode, isPriorityItem) }}
                            suppressHydrationWarning
                        />
                    </div>
                }
                else {
                    artwork = post.artworkImage !== null ? <Link href={`?showModal=${showModalVal}`} aria-label={title ? `View ${title}` : "View artwork"} aria-haspopup="dialog" className='artwork-link' onClick={(e) => handleOverlayImage(e, post)}>
                    <Image
                        alt={title !== "" ? title : "image"}
                        src={post.artworkImage !== null ? post.artworkImage.url : ""}
                        quality={80}
                        width={post.artworkImage !== null ? post.artworkImage.width : 0}
                        height={post.artworkImage !== null ? post.artworkImage.height : 0}
                        placeholder='blur'
                        blurDataURL='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAAXNSR0IArs4c6QAAAA1JREFUGFdjOHf4cAUAB4QCzf7jDSoAAAAASUVORK5CYII='
                        sizes={layout === "masonry"
                            ? "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                            : "(min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"}
                        loading={isPriorityItem ? "eager" : "lazy"}
                        fetchPriority={index === 0 ? "high" : undefined}
                        className={layout === "masonry" ? "block h-auto w-full object-contain" : "h-full w-full object-cover"}
                         /></Link> : <></>
                }
                return (
                    <div
                        key={url+title}
                        className={layout === "masonry"
                            ? `artwork-masonry-item${isPortraitVideo ? " artwork-masonry-item--portrait-video" : ""}`
                            : "aspect-square"}
                    >
                        <div className={layout === "masonry" ? "w-full" : "h-full w-full object-cover"}>
                        {artwork}
                        {/* {post.shortDescription && (
                            <div className="artwork-description mt-1 text-center font-extralight text-sm">
                                {post.shortDescription}
                            </div>
                        )} */}
                        </div>
                    </div>
                )
            })}
            <ImageOverlay 
                post={overlayImage} 
                show={showOverlay} 
                overlayControl={handleOverlayControl} 
                windowWidth={innerWidth}
                type={overlayType}
            />
            {!showOverlay && (
                <BackToTop />
            )}
        </div>
    );
}

export default AllWork