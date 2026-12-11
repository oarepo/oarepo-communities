import React, { useMemo, useState } from "react";
import PropTypes from "prop-types";
import sanitizeHtml from "sanitize-html";
import { i18next } from "@translations/oarepo_communities";
import { useSelector } from "react-redux";
import { Container, Header, Icon, Menu, Message } from "semantic-ui-react";
import { Image } from "react-invenio-forms";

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

function isHttpUrl(string) {
  let url;

  try {
    url = new URL(string);
  } catch (_) {
    return false;
  }

  return url.protocol === "http:" || url.protocol === "https:";
}

export function CommunityInfo({
  imagePlaceholderLink,
  rorIconLink = "/static/images/ror-icon.svg",
}) {
  const community = useSelector(
    (state) => state.deposit.editorState.selectedCommunity,
  );

  const metadata = community?.metadata;

  const curationPolicy = useMemo(
    () => sanitize(metadata?.curation_policy),
    [metadata?.curation_policy],
  );

  const about = useMemo(
    () => sanitize(metadata?.page || metadata?.description),
    [metadata?.page, metadata?.description],
  );
  const [activeTab, setActiveTab] = useState(null);

  if (!community) {
    return (
      <Message
        info
        icon="info circle"
        content={i18next.t(
          "Your record will be submitted without any community.",
        )}
      />
    );
  }

  const tabs = [
    about && {
      key: "about",
      icon: "info",
      label: i18next.t("About"),
      html: about,
    },
    curationPolicy && {
      key: "curation-policy",
      icon: "balance scale",
      label: i18next.t("Curation policy"),
      html: curationPolicy,
    },
  ].filter(Boolean);

  const currentTab = tabs.find((tab) => tab.key === activeTab) ?? tabs[0];

  const typeLabel =
    community.ui?.type?.title_l10n ??
    metadata.type?.title?.en ??
    metadata.type?.id;
  const organizations = metadata.organizations ?? [];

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
            <div
              className="flex align-items-center"
              style={{ gap: "1.5rem", flexWrap: "wrap" }}
            >
              {isHttpUrl(metadata.website) && (
                <span>
                  <Icon name="linkify" />
                  <a
                    href={metadata.website}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {metadata.website}
                  </a>
                </span>
              )}
              {typeLabel && (
                <span>
                  <Icon name="tag" />
                  {typeLabel}
                </span>
              )}
              {organizations.map((org) => (
                <span key={org.id ?? org.name}>
                  <Icon name="building outline" />
                  {org.name}
                  {org.id && (
                    <a
                      href={`https://ror.org/${org.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="ROR"
                    >
                      <img
                        src={rorIconLink}
                        alt="ROR"
                        className="inline-id-icon ml-5"
                        style={{ height: "1em" }}
                      />
                    </a>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Container>

      {tabs.length > 0 && (
        <>
          <Menu secondary pointing role="tablist">
            {tabs.map((tab) => (
              <Menu.Item
                key={tab.key}
                role="tab"
                active={currentTab.key === tab.key}
                onClick={() => setActiveTab(tab.key)}
              >
                <Icon name={tab.icon} />
                {tab.label}
              </Menu.Item>
            ))}
          </Menu>
          <div
            role="tabpanel"
            className="rel-mt-2 rel-mb-2"
            dangerouslySetInnerHTML={{ __html: currentTab.html }}
          />
        </>
      )}
    </Container>
  );
}

CommunityInfo.propTypes = {
  imagePlaceholderLink: PropTypes.string.isRequired,
  rorIconLink: PropTypes.string,
};
