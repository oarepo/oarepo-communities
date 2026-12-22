// SPDX-FileCopyrightText: 2026 CESNET z.s.p.o.
// SPDX-License-Identifier: MIT

import PropTypes from "prop-types";
import { connect, useSelector } from "react-redux";
import { changeSelectedCommunity as changeSelectedCommunityAction } from "@js/invenio_rdm_records/src/deposit/state/actions";
import { CommunitySelection } from "./CommunitySelection";
import { CommunityInfo } from "./CommunityInfo";

function CommunitySelectionFieldComponent({ changeSelectedCommunity, record }) {
  const community = useSelector(
    (state) => state.deposit.editorState.selectedCommunity,
  );

  // If `readOnly` is `undefined`, no community was selected otherwise user has selected community already (`null` means no community selected deliberately by the user).
  const readOnly = community !== undefined;

  if (readOnly) {
    return <CommunityInfo />;
  }

  return (
    <CommunitySelection
      onCommunityChange={changeSelectedCommunity}
      displaySelected
      record={record}
    />
  );
}

CommunitySelectionFieldComponent.propTypes = {
  changeSelectedCommunity: PropTypes.func.isRequired,
  record: PropTypes.object.isRequired,
};

const mapDispatchToProps = (dispatch) => ({
  changeSelectedCommunity: (community) =>
    dispatch(changeSelectedCommunityAction(community)),
});

export const CommunitySelectionField = connect(
  null,
  mapDispatchToProps,
)(CommunitySelectionFieldComponent);
