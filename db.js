const { MongoClient } = require("mongodb");

let client;
let dbConnection;
const uri = process.env.MONGODB_URI;
const port = process.env.PORT || 3000;

// adds language to local links to projects
function localizeLinks(html, lang) {
    return html.replace(/href="\/(?!https?)([^"]+)"/g, `href="/${lang}/$1"`);
}

module.exports = {
    // for establishing connection to the db
    // argument to the function is callback. we pass as an argument another function cb. and this is the function we want to run after the connection is established.
    //version woth promise
    // connectToDb: () => {
    //     return MongoClient.connect(uri)
    //         .then((connectedClient) => {
    //             client = connectedClient;
    //             dbConnection = client.db();
    //         })
    //         .catch((err) => {
    //             console.log(err);
    //         });
    // },

    //version with callback
    connectToDb: (cb) => {
        MongoClient.connect(uri)
            .then((connectedClient) => {
                client = connectedClient;
                dbConnection = client.db();
                return cb();
            })
            .catch((err) => {
                console.log(err);
                return cb(err);
            });
    },
    // returning this connection to the db. we use this value to communicate with the database.
    getDb: () => dbConnection,
    getClient: () => client,
    closeDb: (cb) => {
        if (client) {
            client
                .close()
                .then(() => {
                    client = null;
                    dbConnection = null;
                    cb();
                })
                .catch((err) => cb(err));
        } else {
            cb();
        }
    },
    makePipeline: (type, language, filter = null) => {
        if (type == "siteConfig") {
            let pipeline = [
                { $match: { _id: "siteConfig" } },
                {
                    $project: {
                        language: language,
                        website_title: `$website_title.${language}`,
                        website_title_short: `$website_title_short.${language}`,
                        nav: {
                            $map: {
                                input: "$nav",
                                as: "group",
                                in: {
                                    title: `$$group.title.${language}`,
                                    links: {
                                        $map: {
                                            input: "$$group.links",
                                            as: "link",
                                            in: {
                                                title: `$$link.title.${language}`,
                                                src: "$$link.src",
                                                css_class: "$$link.css_class",
                                            },
                                        },
                                    },
                                },
                            },
                        },
                        copyright: 1,
                    },
                },
            ];
            return pipeline;
        } else if (type == "page") {
            let pipeline = [
                { $match: filter },
                {
                    $project: {
                        _id: 1,
                        slug: 1,
                        language: language,
                        scroll_hint: {
                            $cond: {
                                if: { $ne: ["$scroll_hint", null] },
                                then: `$scroll_hint.${language}`,
                                else: null,
                            },
                        },
                        title: `$title.${language}`,
                        overlay_nav: {
                            img_src: "$overlay_nav.img_src",
                            positioning: 1,
                            overlay_links: {
                                $map: {
                                    input: "$overlay_nav.overlay_links",
                                    as: "item",
                                    in: {
                                        id: "$$item.id",
                                        src: "$$item.src",
                                        color: "$$item.color",
                                        caption: `$$item.caption.${language}`,
                                        caption_coordinates:
                                            "$$item.caption_coordinates",
                                        paths: "$$item.paths",
                                    },
                                },
                            },
                            description: "$overlay_nav.description",
                        },
                        text_blocks: {
                            $map: {
                                input: "$text_blocks",
                                as: "item",
                                in: {
                                    label: "$$item.label",
                                    value: `$$item.value.${language}`,
                                },
                            },
                        },
                    },
                },
            ];
            return pipeline;
        } else if (type == "event") {
            let pipeline = [
                {
                    $project: {
                        past: 1,
                        title: 1,
                        subtitle: 1,
                        datetime: {
                            $cond: {
                                if: { $ne: ["$datetime", null] },
                                then: {
                                    date: {
                                        $getField: {
                                            field: "date",
                                            input: {
                                                $getField: {
                                                    field: language,
                                                    input: "$datetime",
                                                },
                                            },
                                        },
                                    },
                                    time: {
                                        $getField: {
                                            field: "time",
                                            input: {
                                                $getField: {
                                                    field: language,
                                                    input: "$datetime",
                                                },
                                            },
                                        },
                                    },
                                },
                                else: null,
                            },
                        },

                        venue: {
                            $cond: {
                                if: { $ne: ["$venue", null] },
                                then: {
                                    $getField: {
                                        field: language,
                                        input: "$venue",
                                    },
                                },
                                else: null,
                            },
                        },

                        subtitle: {
                            $getField: { field: language, input: "$subtitle" },
                        },

                        collab: {
                            $cond: {
                                if: { $ne: ["$collab", null] },
                                then: {
                                    label: {
                                        $getField: {
                                            field: language,
                                            input: "$collab.label",
                                        },
                                    },
                                    value: "$collab.value",
                                },
                                else: null,
                            },
                        },
                        description: `$description.${language}`,
                        extra: `$extra.${language}`,
                    },
                },
            ];
            return pipeline;
        } else if (type == "catConfig") {
            let pipeline = [
                // { $match: { _id: filter } },
                { $match: filter },
                {
                    $project: {
                        backgroundColor: 1,
                        overlay_nav: {
                            img_src: "$overlay_nav.img_src",
                            positioning: 1,
                            description: "$overlay_nav.description",
                            overlay_links: {
                                $map: {
                                    input: "$overlay_nav.overlay_links",
                                    as: "item",
                                    in: {
                                        id: "$$item.id",
                                        src: "$$item.src",
                                        color: "$$item.color",
                                        caption: `$$item.caption.${language}`,
                                        caption_coordinates:
                                            "$$item.caption_coordinates",
                                        paths: "$$item.paths",
                                    },
                                },
                            },
                        },
                    },
                },
            ];
            return pipeline;
        } else if (type == "project") {
            let pipeline = [
                { $match: filter },
                {
                    $project: {
                        src: 1,
                        img_src: 1,
                        icon_src: 1,
                        title: {
                            $getField: { field: language, input: "$title" },
                        },
                        categories: 1,
                        tags: 1,

                        subtitle: {
                            $getField: { field: language, input: "$subtitle" },
                        },

                        content: {
                            $map: {
                                input: "$content",
                                as: "block",
                                in: {
                                    type: "$$block.type",
                                    variant: {
                                        $cond: {
                                            if: {
                                                $and: [
                                                    {
                                                        $eq: [
                                                            "$$block.type",
                                                            "img",
                                                        ],
                                                    },
                                                    {
                                                        $ne: [
                                                            {
                                                                $type: "$$block.variant",
                                                            },
                                                            "missing",
                                                        ],
                                                    },
                                                ],
                                            },
                                            then: "$$block.variant",
                                            else: "$$REMOVE",
                                        },
                                    },
                                    label: {
                                        $cond: {
                                            if: {
                                                $in: [
                                                    "$$block.type",
                                                    [
                                                        "img",
                                                        "youtube",
                                                        "gallery",
                                                    ],
                                                ],
                                            },
                                            then: {
                                                $getField: {
                                                    field: language,
                                                    input: "$$block.label",
                                                },
                                            },
                                            else: "$$REMOVE",
                                        },
                                    },
                                    value: {
                                        $cond: {
                                            if: {
                                                $in: ["$$block.type", ["text"]],
                                            },
                                            then: {
                                                $getField: {
                                                    field: language,
                                                    input: "$$block.value",
                                                },
                                            },
                                            else: "$$REMOVE",
                                        },
                                    },
                                    spaceValue: {
                                        $cond: {
                                            if: {
                                                $in: [
                                                    "$$block.type",
                                                    ["spacer"],
                                                ],
                                            },
                                            then: "$$block.spaceValue",
                                            else: "$$REMOVE",
                                        },
                                    },
                                    // now handle 3 possible types
                                    src: {
                                        $cond: {
                                            if: {
                                                $and: [
                                                    {
                                                        $ne: [
                                                            "$$block.type",
                                                            "gallery",
                                                        ],
                                                    },
                                                    {
                                                        $ne: [
                                                            "$$block.src",
                                                            null,
                                                        ],
                                                    },
                                                ],
                                            },
                                            then: "$$block.src",
                                            else: "$$REMOVE",
                                        },
                                    },

                                    // Handle gallery.images[] (nested array)
                                    images: {
                                        $cond: {
                                            if: {
                                                $eq: [
                                                    "$$block.type",
                                                    "gallery",
                                                ],
                                            },
                                            then: {
                                                $map: {
                                                    input: "$$block.images",
                                                    as: "img",
                                                    in: {
                                                        src: "$$img.src",
                                                        style: "$$img.style",
                                                    },
                                                },
                                            },
                                            else: "$$REMOVE",
                                        },
                                    },
                                },
                            },
                        },
                        // meta section
                        meta: {
                            title: {
                                $getField: {
                                    field: language,
                                    input: "$meta.title",
                                },
                            },
                            items: {
                                $map: {
                                    input: "$meta.items",
                                    as: "it",
                                    in: {
                                        label: {
                                            $getField: {
                                                field: language,
                                                input: "$$it.label",
                                            },
                                        },
                                        value: {
                                            $map: {
                                                input: "$$it.value",
                                                as: "val",
                                                in: {
                                                    $getField: {
                                                        field: language,
                                                        input: "$$val",
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            ];
            return pipeline;
        }
    },
};
