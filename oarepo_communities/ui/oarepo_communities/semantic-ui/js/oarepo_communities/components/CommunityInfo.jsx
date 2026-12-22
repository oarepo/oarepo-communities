// SPDX-FileCopyrightText: 2026 CESNET z.s.p.o.
// SPDX-License-Identifier: MIT

import sanitizeHtml from "sanitize-html";
import { i18next } from "@translations/oarepo_communities";
import { useSelector } from "react-redux";
import { Container, Header, Icon, Message } from "semantic-ui-react";
import { Image } from "react-invenio-forms";
import OrganizationsList from "@js/invenio_communities/organizations/OrganizationsList";

// Based on ALLOWED_HTML_TAGS / ALLOWED_HTML_ATTRS of invenio-config (invenio_config/default.py), plus the
// extra tags needed for chemistry text (sub/sup) and small.
const SANITIZE_OPTIONS = {
  allowedTags: [
    "a",
    "abbr",
    "acronym",
    "b",
    "blockquote",
    "br",
    "code",
    "div",
    "table",
    "tbody",
    "td",
    "th",
    "tr",
    "em",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "i",
    "li",
    "ol",
    "p",
    "pre",
    "span",
    "strike",
    "strong",
    "sub",
    "sup",
    "u",
    "ul",
    "small",
    "sub",
    "sup",
  ],
  allowedAttributes: {
    "*": ["class"],
    a: ["href", "title", "name", "class", "rel"],
    abbr: ["title"],
    acronym: ["title"],
  },
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
  },
};

function sanitize(html) {
  return html ? sanitizeHtml(html, SANITIZE_OPTIONS) : "";
}

export function CommunityInfo() {
  const imagePlaceholderLink = "/static/images/square-placeholder.png";

  const community = useSelector(
    (state) => state.deposit.editorState.selectedCommunity,
  );

  const metadata = community?.metadata;
  const curationPolicy = sanitize(metadata?.curation_policy);
  const about = sanitize(metadata?.page || metadata?.description);

  if (!community) {
    return (
      <Message
        info
        icon="info circle"
        content={i18next.t(
          "Your record will be submitted as an individual deposit and will not belong to any community.",
        )}
      />
    );
  }

  const sections = [
    about && {
      key: "about",
      icon: "info",
      title: i18next.t("About"),
      html: about,
    },
    curationPolicy && {
      key: "curation-policy",
      icon: "balance scale",
      title: i18next.t("Curation policy"),
      html: curationPolicy,
    },
  ].filter(Boolean);

  const typeLabel =
    community.ui?.type?.title_l10n ??
    metadata.type?.title?.en ??
    metadata.type?.id;

  const organizations = metadata.organizations;
  return (
    <Container
      className="page-subheader-outer compact ml-0-mobile mr-0-mobile"
      fluid
    >
      <Container className="page-subheader">
        <div className="page-subheader-element">
          <Image
            rounded
            className="community-header-logo"
            src={community.links?.logo || imagePlaceholderLink}
            fallbackSrc={imagePlaceholderLink}
          />
        </div>
        <div className="page-subheader-element">
          <div>
            <Header as="h2" className="mb-5">
              {metadata.title}
            </Header>
            <div className="flex align-items-center mb-5 tablet computer only">
              {metadata.website && (
                <span className="inline-computer mt-5 rel-mr-1">
                  <Icon name="linkify" />
                  {metadata.website}
                </span>
              )}
              {typeLabel && (
                <span className="inline-computer mt-5 rel-mr-1">
                  <Icon name="tag" />
                  {typeLabel}
                </span>
              )}
              <OrganizationsList
                organizations={organizations}
              ></OrganizationsList>
            </div>
          </div>
        </div>
      </Container>

      {sections.map((section) => (
        <section key={section.key} className="rel-mt-2 rel-mb-2">
          <Header as="h4" dividing>
            <Header.Content>
              <Icon name={section.icon} size="small" />
              {section.title}
            </Header.Content>
          </Header>
          <div dangerouslySetInnerHTML={{ __html: section.html }} />
        </section>
      ))}
    </Container>
  );
}
