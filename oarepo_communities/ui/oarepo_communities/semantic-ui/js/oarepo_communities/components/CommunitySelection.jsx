/*
 * SPDX-FileCopyrightText: 2020-2023 CERN.
 * SPDX-FileCopyrightText: 2026 CESNET z.s.p.o.
 * SPDX-License-Identifier: MIT
 */

import PropTypes from "prop-types";
import { useEffect, useMemo, useState } from "react";
import { connect } from "react-redux";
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

export function CommunitySelectionComponent({
  chosenCommunity = undefined,
  userCommunitiesMemberships = undefined,
  displaySelected = false,
  onCommunityChange,
  apiConfigs = undefined,
  record = null,
  isInitialSubmission = true,
  overriddenComponents = undefined,
  CommunityListItem = undefined,
  pagination = undefined,
  autofocus = undefined,
}) {
  const [localChosenCommunity, setLocalChosenCommunity] =
    useState(chosenCommunity);

  useEffect(() => {
    setLocalChosenCommunity(chosenCommunity);
  }, [chosenCommunity]);

  const contextValue = useMemo(
    () => ({
      setLocalCommunity: (community) => {
        onCommunityChange(community);
        setLocalChosenCommunity(community);
      },
      getChosenCommunity: () => localChosenCommunity,
      userCommunitiesMemberships: userCommunitiesMemberships ?? {},
      displaySelected,
    }),
    [
      localChosenCommunity,
      onCommunityChange,
      userCommunitiesMemberships,
      displaySelected,
    ],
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
        apiConfigs={apiConfigs}
        record={record}
        isInitialSubmission={isInitialSubmission}
        overriddenComponents={overriddenComponents}
        myCommunitiesEnabled={false} // Value `false` renders the search bar centered.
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
  chosenCommunity: PropTypes.object,
  userCommunitiesMemberships: PropTypes.object,
  displaySelected: PropTypes.bool,
  onCommunityChange: PropTypes.func.isRequired,
  apiConfigs: PropTypes.object,
  record: PropTypes.object,
  isInitialSubmission: PropTypes.bool,
  overriddenComponents: PropTypes.object,
  CommunityListItem: PropTypes.elementType,
  pagination: PropTypes.bool,
  autofocus: PropTypes.bool,
};

const mapStateToProps = (state) => ({
  userCommunitiesMemberships: state.deposit.config.user_communities_memberships,
});

export const CommunitySelection = connect(
  mapStateToProps,
  null,
)(CommunitySelectionComponent);
