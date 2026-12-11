import React from "react";
import PropTypes from "prop-types";
import { i18next } from "@translations/oarepo_communities";
import { useSelector } from "react-redux";
import { Container } from "semantic-ui-react";
import { Image } from "react-invenio-forms";

export const CommunityInfo = ({ imagePlaceholderLink }) => {
  const community = useSelector(
    (state) => state.deposit.editorState.selectedCommunity,
  );
  if (!community) {
    return <span>{i18next.t("No community was selected.")}</span>; // TODO: decide what to render
  }

  // TODO: take inspiration from https://datarepo.eosc.cz/communities/imc-cas/curation-policy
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
        <div className="page-subheader-element flex align-items-center">
          {community.metadata.title}
        </div>
      </Container>
      <p>About | Curation Policy</p>
    </Container>
  );
};

CommunityInfo.propTypes = {
  imagePlaceholderLink: PropTypes.string.isRequired,
};
