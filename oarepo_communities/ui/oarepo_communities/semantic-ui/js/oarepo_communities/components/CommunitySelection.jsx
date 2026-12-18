/*
 * SPDX-FileCopyrightText: 2020-2023 CERN.
 * SPDX-FileCopyrightText: 2026 CESNET z.s.p.o.
 * SPDX-License-Identifier: MIT
 */

import PropTypes from "prop-types";
import { useMemo } from "react";
import { connect } from "react-redux";
import { i18next } from "@translations/oarepo_communities";
import {
  Button,
  Divider,
  Header,
  Icon,
  Message,
  MessageContent,
  MessageHeader,
} from "semantic-ui-react";
import { i18next } from "@translations/oarepo_communities";
import { CommunitySelectionSearch } from "@js/invenio_rdm_records";
import { CommunityContext } from "@js/invenio_rdm_records/src/deposit/components/CommunitySelectionModal/CommunityContext";

// `myApiConfigs` is a config for a community search app, where only users' communities, where they belong to, are listed.
// The object inside is called `allCommunities`, as this is what is required by the `CommunitySelectionSearch` component in `invenio-rdm-records`.
// When used in `CommunitySelectionSearch`, set its prop `myCommunitiesEnabled` to `false`.
const myApiConfigs = {
  allCommunities: {
    initialQueryState: { size: 5, page: 1, sortBy: "bestmatch" },
    searchApi: {
      axios: {
        url: "/api/user/communities",
        headers: { Accept: "application/vnd.inveniordm.v1+json" },
      },
    },
    appId: "Oarepo.Communities.CommunitySelectionSearch.MyCommunities",
    toggleText: i18next.t("Search in my communities"),
  },
};

export function CommunitySelectionComponent({
  community = undefined,
  userCommunitiesMemberships = undefined,
  displaySelected = false,
  onCommunityChange,
  record = null,
  isInitialSubmission = true,
  CommunityListItem = undefined,
  pagination = undefined,
  autofocus = undefined,
}) {
  const contextValue = useMemo(
    () => ({
      setLocalCommunity: (selectedCommunity) =>
        onCommunityChange(selectedCommunity),
      getChosenCommunity: () => community,
      userCommunitiesMemberships: userCommunitiesMemberships ?? {},
      displaySelected,
    }),
    [community, onCommunityChange, userCommunitiesMemberships, displaySelected],
  );

  const continueWithoutCommunity = () => onCommunityChange(null);

  return (
    <CommunityContext.Provider value={contextValue}>
      <Header as="h3">{i18next.t("Select community")}</Header>

      <Message icon>
        <Icon name="warning circle" />
        <MessageContent>
          {i18next.t("Choice is permanent once you select a community!")}
        </MessageContent>
      </Message>

      <Divider />

      <CommunitySelectionSearch
        apiConfigs={myApiConfigs}
        record={record}
        isInitialSubmission={isInitialSubmission}
        myCommunitiesEnabled={false} // We do not allow `myCommunities` here (the trick is that for us, `allCommunities` fetches user's communities only).
        CommunityListItem={CommunityListItem}
        pagination={pagination}
        autofocus={autofocus}
      />

      <>
        <Divider />
        <Message>
          <MessageHeader>{i18next.t("No community needed?")}</MessageHeader>
          <MessageContent>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              {i18next.t(
                "You can also continue without selecting any community.",
              )}
              <Button
                type="button"
                basic
                size="tiny"
                content={i18next.t("Continue without community")}
                onClick={continueWithoutCommunity}
              />
            </div>
          </MessageContent>
        </Message>
      </>
    </CommunityContext.Provider>
  );
}

CommunitySelectionComponent.propTypes = {
  community: PropTypes.object,
  userCommunitiesMemberships: PropTypes.object,
  displaySelected: PropTypes.bool,
  onCommunityChange: PropTypes.func.isRequired,
  record: PropTypes.object,
  isInitialSubmission: PropTypes.bool,
  CommunityListItem: PropTypes.elementType,
  pagination: PropTypes.bool,
  autofocus: PropTypes.bool,
};

const mapStateToProps = (state) => ({
  community: state.deposit.editorState.selectedCommunity,
  userCommunitiesMemberships: state.deposit.config.user_communities_memberships,
});

export const CommunitySelection = connect(
  mapStateToProps,
  null,
)(CommunitySelectionComponent);
