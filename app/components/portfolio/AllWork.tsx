'use client'
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from "next/image";
import BackToTop from '../icons/BackToTop';
import ImageOverlay from './ImageOverlay';

interface PortfolioImages {
    url: string;
    width: number;
    height: number;
}

interface PortfolioImagesProps {
    images: PortfolioImages[]
}

const prepareFramerateEmbedForScroll = (embedCode: string) => embedCode.replace(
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

        embedUrl.searchParams.set("autoplay", "true");
        embedUrl.searchParams.set("loop", "true");
        embedUrl.searchParams.set("muted", "true");
        const lazySource = embedUrl.toString().replace(/&/g, "&amp;");
        return `${iframeStart} data-scroll-play-src=${quote}${lazySource}${quote}${iframeEnd}`;
    }
);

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

        const videos = artworkGrid.querySelectorAll<HTMLVideoElement>(".artwork-scroll-video");
        const embeds = artworkGrid.querySelectorAll<HTMLIFrameElement>("iframe[data-scroll-play-src]");
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                const isVisible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
                if (entry.target instanceof HTMLVideoElement) {
                    if (isVisible) {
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
                } else if (entry.target instanceof HTMLIFrameElement) {
                    const source = entry.target.dataset.scrollPlaySrc;
                    if (!source) {
                        return;
                    }

                    if (isVisible) {
                        if (entry.target.getAttribute("src") !== source) {
                            entry.target.setAttribute("src", source);
                        }
                    } else {
                        entry.target.removeAttribute("src");
                    }
                }
            });
        }, { threshold: 0.25 });

        videos.forEach((video) => observer.observe(video));
        embeds.forEach((embed) => observer.observe(embed));

        return () => {
            observer.disconnect();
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
        <div ref={artworkGridRef} className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4'>
            {images.map((post: any) => {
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
                let artwork = <></>
                if (isVideo) {
                    const posterAttr = "videoImage" in post && post.videoImage !== null ? post.videoImage.url : "/video_poster_default.png";
                    artwork = <div className='video-container'><video className="artwork-scroll-video" width={"100%"} height={"100%"} poster={posterAttr} controls loop muted playsInline preload="none">
                                <source src={post.artworkImage.url} type="video/mp4" />
                                    Your browser does not support the video tag.
                                </video></div>
                }
                else if(embeddedVideoCode !== "") {
                    artwork = <div
                        className="video-container artwork-scroll-embed"
                        dangerouslySetInnerHTML={{ __html: prepareFramerateEmbedForScroll(embeddedVideoCode) }}
                        suppressHydrationWarning
                    />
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
                        sizes="100vw"
                        className='h-full w-full object-cover'
                         /></Link> : <></>
                }
                return (
                    <div key={url+title} className="aspect-square">
                        <div className='h-full w-full object-cover'>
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