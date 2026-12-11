import PropTypes from "prop-types";
import { connect } from "react-redux";
import { changeSelectedCommunity } from "@js/invenio_rdm_records/src/deposit/state/actions";
import { CommunitySelection } from "./CommunitySelection";
import { CommunityInfo } from "./CommunityInfo";

function CommunityHeaderComponent({
  changeSelectedCommunity,
  community = undefined,
  imagePlaceholderLink,
  record,
  readOnly = false,
  apiConfigs = undefined,
  overriddenComponents = undefined,
}) {
  if (readOnly) {
    return <CommunityInfo imagePlaceholderLink={imagePlaceholderLink} />;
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

CommunityHeaderComponent.propTypes = {
  imagePlaceholderLink: PropTypes.string.isRequired,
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
    dispatch(changeSelectedCommunity(community)),
});

export const CommunityHeader = connect(
  mapStateToProps,
  mapDispatchToProps,
)(CommunityHeaderComponent);
