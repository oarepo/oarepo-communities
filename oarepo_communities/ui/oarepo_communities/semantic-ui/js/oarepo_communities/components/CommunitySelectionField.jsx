import PropTypes from "prop-types";
import { connect } from "react-redux";
import { changeSelectedCommunity as changeSelectedCommunityAction } from "@js/invenio_rdm_records/src/deposit/state/actions";
import { CommunitySelection } from "./CommunitySelection";
import { CommunityInfo } from "./CommunityInfo";

function CommunitySelectionFieldComponent({
  changeSelectedCommunity,
  community = undefined,
  record,
  readOnly = false,
  apiConfigs = undefined,
  overriddenComponents = undefined,
}) {
  if (readOnly) {
    return <CommunityInfo />;
  }

  return (
    <CommunitySelection
      chosenCommunity={community}
      onCommunityChange={changeSelectedCommunity}
      displaySelected
      record={record}
      apiConfigs={apiConfigs}
      overriddenComponents={overriddenComponents}
    />
  );
}

CommunitySelectionFieldComponent.propTypes = {
  community: PropTypes.object,
  changeSelectedCommunity: PropTypes.func.isRequired,
  record: PropTypes.object.isRequired,
  readOnly: PropTypes.bool,
  apiConfigs: PropTypes.object,
  overriddenComponents: PropTypes.object,
};

const mapStateToProps = (state) => ({
  community: state.deposit.editorState.selectedCommunity,
});

const mapDispatchToProps = (dispatch) => ({
  changeSelectedCommunity: (community) =>
    dispatch(changeSelectedCommunityAction(community)),
});

export const CommunitySelectionField = connect(
  mapStateToProps,
  mapDispatchToProps,
)(CommunitySelectionFieldComponent);
