import PropTypes from "prop-types";
import { i18next } from "@translations/oarepo_communities";
import { connect } from "react-redux";
import { changeSelectedCommunity as changeSelectedCommunityAction } from "@js/invenio_rdm_records/src/deposit/state/actions";
import { CommunitySelection } from "./CommunitySelection";
import { CommunityInfo } from "./CommunityInfo";

// `myApiConfigs` is a config for a community search app, where only users' communities, where they belong to, are listed.
// The object inside is called `allCommunities`, as this is what is required by the `CommunitySelectionSearch` component in `invenio-rdm-records`.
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

function CommunitySelectionFieldComponent({
  changeSelectedCommunity,
  community = undefined,
  record,
  readOnly = false,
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
      apiConfigs={myApiConfigs}
      overriddenComponents={overriddenComponents}
    />
  );
}

CommunitySelectionFieldComponent.propTypes = {
  community: PropTypes.object,
  changeSelectedCommunity: PropTypes.func.isRequired,
  record: PropTypes.object.isRequired,
  readOnly: PropTypes.bool,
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
