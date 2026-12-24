import type { Document } from "@contentful/rich-text-types";

export interface SingleMotionMediaPieceContent { 
    title: string;
    slug: string;
    motionMedia: {
        url: string;
        width?: number | null;
        height?: number | null;
    };
    motionMediaVideoImage: {
        url: string;
        width: number;
        height: number;
    } | null;
    visualDevelopmentCollection: {
        items: VisualDevelopmentItem[];
        total?: number;
    };
    description?: any;
    visualDevelopmentDescription?: {
        json?: Document;
    } | null;
    embeddedMotionMediaVideo?: any;
}

export interface VisualDevelopmentItem {
    title?: string | null;
    description?: {
        json?: any;
    } | null;
    mediaPosition?: string | null;
    oppositeMedia?: string | null;
    vdMotionMediaVideoImage?: {
        url: string;
        width: number;
        height: number;
        title?: string | null;
    } | null;
    mediaManyCollection?: {
        items: {
            url?: string | null;
            width?: number | null;
            height?: number | null;
            title?: string | null;
            contentType?: string | null;
        }[];
    } | null;
    embeddedMedia?: {
        json?: any;
        links?: {
            assets?: {
                block?: {
                    sys?: {
                        id?: string;
                    };
                    url?: string | null;
                    width?: number | null;
                    height?: number | null;
                    title?: string | null;
                    contentType?: string | null;
                }[];
            };
        };
    } | null;
}

export interface MotionMediaContentShort {
    slug: string;
    title?: string;
    motionMediaVideoImage?: {
        url: string;
        width: number;
        height: number;
    } | null;
}

export interface Post {
    height: number;
    url: string;
    width: number;
}

export interface ReelContent {
    title: string;
    shortDescription: string;
    embeddedVideoReel: any;
}