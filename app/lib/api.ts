import { Config } from "../../config"
import { VISUAL_DEVELOPMENT_PAGE_SIZE } from "./scrollPagination";
// Set a variable that contains all the fields needed for articles when a fetch for
// content is performed
const ARTWORK_GRAPHQL_FIELDS = `
  title
  artworkImage {
    url
    width
    height
  }
  videoImage {
    url
    width
    height
  }
  embeddedVideo {
    json
  }
`;

const PAGE_GRAPHQL_FIELDS = `
  title
  picture {
    url
    width
    height
    title
  }
  file {
    url
  }
  fileLabel
  body {
    json
  }
`;

const MOTION_MEDIA_LIST_GRAPHQL_FIELDS = `
  slug
  title
  motionMediaVideoImage {
    url
    width
    height
    title
  }
`

const VISUAL_DEVELOPMENT_ITEM_GRAPHQL_FIELDS = `
  title
  description {
    json
  }
  vdMotionMediaVideoImage {
    url
    width
    height
    title
  }
  mediaPosition
  oppositeMedia
  mediaManyCollection {
    items {
      url
      width
      height
      title
      contentType
    }
  }
  embeddedMedia {
    json
    links {
      assets {
        block {
          sys {
            id
          }
          url
          width
          height
          title
          contentType
        }
      }
    }
  }
`;

const MOTION_MEDIA_PIECE_GRAPHQL_FIELDS = `
  title
  slug
  description {
    json
  }
  motionMedia {
    url
    width
    height
  }
  motionMediaVideoImage {
    url
    width
    height
    title
  }
  embeddedMotionMediaVideo {
    json
  }
  visualDevelopmentDescription {
    json
  }
  visualDevelopmentCollection(limit: ${VISUAL_DEVELOPMENT_PAGE_SIZE}) {
    total
    items {
      ${VISUAL_DEVELOPMENT_ITEM_GRAPHQL_FIELDS}
    }
  }
`;

const REEL_GRAPHQL_FIELDS = `
  title
  shortDescription
  embeddedVideoReel {
    json
  }
`;

const VISUAL_DEVELOPMENT_GRAPHQL_FIELDS = `
  title
  imageCollection {
    items {
      url
      width
      height
      title
    }
  }
`

const MOTION_MEDIA_ORDERING_GRAPHQL_FIELDS = `
  slug
  title
`

const PLAY_ORDERING_GRAPHQL_FIELDS = `
  title
`

async function fetchGraphQL(
  query: string,
  preview = false,
  cacheTags: string[],
  variables: Record<string, string | number | string[]> = {}
) {
  if (typeof Config.contentful.spaceId === "undefined") {
    return false;
  }

  const body = Object.keys(variables).length > 0
    ? JSON.stringify({ query, variables })
    : JSON.stringify({ query });

  return fetch(
   `https://graphql.contentful.com/content/v1/spaces/${Config.contentful.spaceId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Switch the Bearer token depending on whether the fetch is supposed to retrieve live
        // Contentful content or draft content
        Authorization: `Bearer ${
          preview
            ? Config.contentful.previewAccessToken
            : Config.contentful.accessToken
        }`,
      },
      body: body,
      // Associate all fetches for articles with an "artwork" cache tag so content can
      // be revalidated or updated from Contentful on publish
      cache: 'force-cache',
      next: { tags: cacheTags },
    }
  ).then((response) => response.json());
}

function extractArtworkEntries(fetchResponse: any) {
  return fetchResponse?.data?.artworkCollection?.items;
}

export async function getAllArtwork(
  // We don't need a limit but we had one so set it really high.
  limit = 300,
  // By default this function will return published content but will provide an option to
  // return draft content for reviewing articles before they are live
  isDraftMode = false
) {
  const artwork = await fetchGraphQL(
    `query {
        artworkCollection(limit: ${limit}, preview: ${
      isDraftMode ? "true" : "false"
    }, order: [sys_publishedAt_DESC]) {
          items {
            ${ARTWORK_GRAPHQL_FIELDS}
          }
        }
      }`,
    isDraftMode,
    ["artwork"]
  );

  return extractArtworkEntries(artwork);
}

export async function getAllArtworkByCategory(
  category: string = "",
  // We don't need a limit but we had one so set it really high.
  limit = 300,
  // By default this function will return published content but will provide an option to
  // return draft content for reviewing articles before they are live
  isDraftMode = false
) {
  const artwork = await fetchGraphQL(
    `query {
        artworkCollection(where: { category: "${category}" }, 
        limit: ${limit}, preview: ${
      isDraftMode ? "true" : "false"
    }, order: [sys_publishedAt_DESC]) {
          items {
            ${ARTWORK_GRAPHQL_FIELDS}
          }
        }
      }`,
    isDraftMode,
    ["artwork"]
  );

  return extractArtworkEntries(artwork);
}

export async function getArtwork(
  slug: string,
  isDraftMode = false
) {
  const extractArtworkEntries = await fetchGraphQL(
    `query {
        artworkCollection(limit: 1, preview: ${
      isDraftMode ? "true" : "false"
    }) {
          items {
            ${ARTWORK_GRAPHQL_FIELDS}
          }
        }
      }`,
    isDraftMode,
    ["artwork"]
  );
  return extractArtworkEntries(extractArtworkEntries)[0];
}

export async function getAbout(
  isDraftMode = false
) {
  const about = await fetchGraphQL(
    `query {
        pageCollection(where: {title: "About"}, limit: 1, preview: ${
      isDraftMode ? "true" : "false"
    }) {
          items {
            ${PAGE_GRAPHQL_FIELDS}
          }
        }
      }`,
    isDraftMode,
    ["page-about"]
  );
  return about;
}

export async function getLogo(
  isDraftMode = false
) {
  const logo = await fetchGraphQL(
    `query {
        pageCollection(where: {title: "Logo"}, limit: 1, preview: ${
      isDraftMode ? "true" : "false"
    }) {
          items {
            ${PAGE_GRAPHQL_FIELDS}
          }
        }
      }`,
    isDraftMode,
    ["page-logo"]
  );
  return logo;
}

export async function getAllSocialMedia(
  isDraftMode = false
) {
  const socialMedia = await fetchGraphQL(
    `query {
      socialMediaCollection {
        items {
          name
          url
        }
      }
    }`,
    isDraftMode,
    ["social-media"]
  );
  return socialMedia;
}

export async function getWebsiteMetaData(
  isDraftMode = false
) {
  const data = await fetchGraphQL(
    `query {
      websiteMetaDataCollection {
        items {
          authorName
        }
      }
    }`,
    isDraftMode,
    ["meta-data"]
  );
  return data;
}

export async function getAllMotionMediaPieces(
  limit = 50,
  isDraftMode = false
) {
  const motionMediaPieces = await fetchGraphQL(
    `query {
      motionMediaPieceCollection(limit: ${limit}) {
        items {
          ${MOTION_MEDIA_LIST_GRAPHQL_FIELDS}
        }
      }
    }`,
    // Pass the slug as a variable
    isDraftMode,
    ["motion-media-piece"]
  );

  return motionMediaPieces?.data?.motionMediaPieceCollection?.items;
}

export async function getFeaturedMotionMediaPieces(
  limit = 50,
  isDraftMode = false
) {
  const motionMediaPieces = await fetchGraphQL(
    `query {
      motionMediaPieceCollection(where: {featured: true}) {
        items {
          ${MOTION_MEDIA_LIST_GRAPHQL_FIELDS}
        }
      }
    }`,
    // Pass the slug as a variable
    isDraftMode,
    ["featured-motion-media-pieces"]
  );

  return motionMediaPieces?.data?.motionMediaPieceCollection?.items;
}

export async function getMotionMediaPiece(
  slug: string,
  isDraftMode = false
) {
  const motionMediaPiece = await fetchGraphQL(
    `query GetMotionMediaPiece($slug: String!) {
      motionMediaPieceCollection(where: {slug: $slug}, limit: 1) {
        items {
          ${MOTION_MEDIA_PIECE_GRAPHQL_FIELDS}
        }
      }
    }`,
    isDraftMode,
    ["motion-media-piece"],
    { slug }
  );

  return motionMediaPiece?.data?.motionMediaPieceCollection?.items[0];
}

export async function getVisualDevelopmentPage(
  slug: string,
  skip: number,
  limit: number
) {
  const visualDevelopmentPage = await fetchGraphQL(
    `query GetVisualDevelopmentPage($slug: String!, $skip: Int!, $limit: Int!) {
      motionMediaPieceCollection(where: {slug: $slug}, limit: 1) {
        items {
          visualDevelopmentCollection(skip: $skip, limit: $limit) {
            total
            items {
              ${VISUAL_DEVELOPMENT_ITEM_GRAPHQL_FIELDS}
            }
          }
        }
      }
    }`,
    false,
    ["motion-media-piece"],
    { slug, skip, limit }
  );

  return visualDevelopmentPage?.data?.motionMediaPieceCollection?.items[0]?.visualDevelopmentCollection;
}

// Probably deprecated but leaving for now just in case.
// If this is brought back then add the following to MOTION_MEDIA_PIECE_GRAPHQL_FIELDS:
/*
  visualDevelopmentCollection {
    items {
      sys {
        id
      }
    }
  }
*/
export async function getVisualDevelopmentReferences(
  ids: string[],
  isDraftMode = false
) {
  const visualDevelopmentReferences = await fetchGraphQL(
    `query GetVisualDevelopment($ids: [String!]) {
      visualDevelopmentCollection(where: { sys: { id_in: $ids } }) {
    	  items {
          ${VISUAL_DEVELOPMENT_GRAPHQL_FIELDS}
        }
      }
    }`,
    isDraftMode,
    ["visual-development-references"],
    { ids }
  );

  return visualDevelopmentReferences?.data?.visualDevelopmentCollection?.items;
}

export async function getMotionMediaOrder(
  // We don't need a limit but we had one so set it really high.
  limit = 1,
  // By default this function will return published content but will provide an option to
  // return draft content for reviewing articles before they are live
  isDraftMode = false
) {
  const motionMediaOrder = await fetchGraphQL(
    `query {
        motionMediaOrderingCollection(limit: ${limit}, preview: ${
      isDraftMode ? "true" : "false"
    }) {
          items {
          orderCollection {
            items {
              ${MOTION_MEDIA_ORDERING_GRAPHQL_FIELDS}
            }
          }
        }
      }
    }`,
    isDraftMode,
    ["motion-media-order"]
  );

  return motionMediaOrder?.data?.motionMediaOrderingCollection?.items;
}

export async function getPlayArtworkOrder(
  // We don't need a limit but we had one so set it really high.
  limit = 1,
  // By default this function will return published content but will provide an option to
  // return draft content for reviewing articles before they are live
  isDraftMode = false
) {
  const playArtworkOrder = await fetchGraphQL(
    `query {
        playOrderingCollection(limit: ${limit}, preview: ${
      isDraftMode ? "true" : "false"
    }) {
          items {
          orderCollection {
            items {
              ${PLAY_ORDERING_GRAPHQL_FIELDS}
            }
          }
        }
      }
    }`,
    isDraftMode,
    ["play-artwork-order"]
  );

  return playArtworkOrder?.data?.playOrderingCollection?.items;
}

export async function getMotionReel(isDraftMode = false) {
  const motionReel = await fetchGraphQL(
    `query {
      reelCollection(limit: 1) {
        items {
          ${REEL_GRAPHQL_FIELDS}
        }
      }
    }`,
    // Pass the slug as a variable
    isDraftMode,
    ["reel"]
  );

  return motionReel?.data?.reelCollection?.items?.[0];
}