// SPDX-FileCopyrightText: 2026 CESNET z.s.p.o.
// SPDX-License-Identifier: MIT

import PropTypes from "prop-types";
import { connect } from "react-redux";
import { changeSelectedCommunity as changeSelectedCommunityAction } from "@js/invenio_rdm_records/src/deposit/state/actions";
import { CommunitySelection } from "./CommunitySelection";
import { CommunityInfo } from "./CommunityInfo";

function CommunitySelectionFieldComponent({
  changeSelectedCommunity,
  record,
  readOnly = false,
}) {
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
  readOnly: PropTypes.bool,
};

const mapDispatchToProps = (dispatch) => ({
  changeSelectedCommunity: (community) =>
    dispatch(changeSelectedCommunityAction(community)),
});

export const CommunitySelectionField = connect(
  null,
  mapDispatchToProps,
)(CommunitySelectionFieldComponent);
