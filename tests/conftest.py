# SPDX-FileCopyrightText: 2025 CESNET z.s.p.o
# SPDX-License-Identifier: MIT

from __future__ import annotations

import os

import pytest
from invenio_app.factory import create_api
from invenio_i18n import lazy_gettext as _
from invenio_rdm_records.services.generators import IfNewRecord, RecordOwners
from invenio_records_permissions.generators import (
    AnyUser,
    AuthenticatedUser,
    SameAs,
    SystemProcess,
)
from oarepo_model.customizations import PrependMixin
from oarepo_rdm import rdm_minimal_preset
from oarepo_requests.model.presets.requests import requests_preset
from oarepo_requests.receiver import default_workflow_receiver_function
from oarepo_requests.services.permissions.generators import RequestActive
from oarepo_workflows import (
    AutoApprove,
    IfInState,
    Workflow,
    WorkflowRequest,
    WorkflowRequestPolicy,
    WorkflowTransitions,
)
from oarepo_workflows.model.presets import workflows_preset
from oarepo_workflows.services.permissions import DefaultWorkflowPermissions, IfRDMRecordPassed
from oarepo_workflows.services.permissions.composite import RequireAll
from pytest_oarepo.permission_generators import UserGenerator

from oarepo_communities.model.presets import communities_preset
from oarepo_communities.services.permissions.generators import (
    CommunitiesAwareInAnyWorkflow,
    CommunityMembers,
    CommunityRole,
    DefaultCommunityRole,
    IfNoRecordOrData,
    InAnyContextCommunity,
    PrimaryCommunityRole,
    RecordOwnerInDefaultRecordCommunity,
    RecordOwnerInRecordCommunity,
    TargetCommunityRole,
)
from oarepo_communities.services.permissions.policy import (
    CommunityDefaultWorkflowPermissions,
    CommunityPermissionPolicy,
)

pytest_plugins = [
    "pytest_oarepo.communities.fixtures",
    "pytest_oarepo.communities.records",
    "pytest_oarepo.requests.fixtures",
    "pytest_oarepo.records",
    "pytest_oarepo.fixtures",
    "pytest_oarepo.users",
    "pytest_oarepo.files",
    "pytest_oarepo.roles",
]


@pytest.fixture(autouse=True)
def init_communities_custom_fields(app, init_communities_cf):
    return init_communities_cf


@pytest.fixture(scope="module", autouse=True)
def location(location):
    return location


@pytest.fixture
def urls():
    return {"BASE_URL": "/communities-test", "BASE_URL_REQUESTS": "/requests"}


@pytest.fixture(scope="session")
def model_types():
    """Model types fixture."""
    # Define the model types used in the tests
    return {
        "Metadata": {
            "properties": {
                "title": {"type": "fulltext+keyword", "required": True},
                "creators": {
                    "type": "array",
                    "items": {"type": "keyword"},
                },
                "contributors": {
                    "type": "array",
                    "items": {"type": "keyword"},
                },
            }
        }
    }


class CommunitiesAwareRecordPermissions:
    """Record-service create check that passes each workflow the communities allowing it."""

    can_create = (SystemProcess(), CommunitiesAwareInAnyWorkflow("create"))


@pytest.fixture(scope="session")
def communities_model(model_types):
    from oarepo_model.api import model

    model = model(
        name="communities_test",
        version="1.0.0",
        presets=[
            rdm_minimal_preset,
            workflows_preset,
            requests_preset,
            communities_preset,
        ],
        types=[model_types],
        metadata_type="Metadata",
        # applied after all presets, so it takes precedence over the presets' can_create
        customizations=[PrependMixin("PermissionPolicy", CommunitiesAwareRecordPermissions)],
        configuration={},
    )
    model.register()
    return model


@pytest.fixture
def record_service(communities_model):
    return communities_model.proxies.current_service


@pytest.fixture
def requests_service():
    from oarepo_requests.proxies import current_requests_service

    return current_requests_service


@pytest.fixture
def base_model_schema():
    return "local://thesis-1.0.0.json"


class TestCommunityWorkflowPermissions(CommunityDefaultWorkflowPermissions):
    """Test workflow permissions with community roles."""

    # communities context exists only for the record-less create check; with a record
    # (e.g. can_manage_files below) the role is resolved against the record's community
    can_create = (
        IfNoRecordOrData(
            then_=[InAnyContextCommunity(DefaultCommunityRole("owner"))],
            else_=[DefaultCommunityRole("owner")],
        ),
    )

    can_read = (
        RecordOwners(),
        AuthenticatedUser(),  # need for request receivers - temporary
        CommunityRole("owner"),
        IfInState(
            "published",
            [AnyUser()],
        ),
    )

    can_read_all_records = (
        RecordOwners(),
        CommunityRole("owner"),
        CommunityRole("curator"),
    )

    can_manage_files = (SameAs("can_create"),)

    can_update = (
        IfInState("draft", [RecordOwners()]),
        IfInState("publishing", [RecordOwners()]),
        IfInState("published", [CommunityRole("owner")]),
    )

    can_delete = (
        IfInState("draft", [RecordOwners()]),
        IfInState("publishing", [RecordOwners()]),
        IfInState("deleting", [RequestActive()]),
    )

    can_submit_record = (AuthenticatedUser(),)


class TestWithCuratorCommunityWorkflowPermissions(TestCommunityWorkflowPermissions):
    """Like TestCommunityWorkflowPermissions but curator can read all records."""

    can_read = (
        *TestCommunityWorkflowPermissions.can_read,
        DefaultCommunityRole("curator"),
    )


class TestWithRecordOwnerInRecordCommunityWorkflowPermissions(TestWithCuratorCommunityWorkflowPermissions):
    """Like TestWithCuratorCommunityWorkflowPermissions but record owner in record community can read."""

    can_read = (
        RecordOwnerInRecordCommunity(),
        IfInState(
            "published",
            [AnyUser()],
        ),
    )


class TestWithRecordOwnerInDefaultRecordCommunityWorkflowPermissions(TestWithCuratorCommunityWorkflowPermissions):
    """Like TestWithCuratorCommunityWorkflowPermissions but record owner in default community can read."""

    can_read = (
        RecordOwnerInDefaultRecordCommunity(),
        IfInState(
            "published",
            [AnyUser()],
        ),
    )


class TestRestrictedReadWorkflowPermissions(TestCommunityWorkflowPermissions):
    """Like TestCommunityWorkflowPermissions but published records are not public."""

    can_read = (
        RecordOwners(),
        CommunityRole("owner"),
    )


class DefaultRequests(WorkflowRequestPolicy):
    """Default requests with record owner as the only requester."""

    publish_draft = WorkflowRequest(
        requesters=[IfInState("draft", [RecordOwnerInDefaultRecordCommunity()])],
        recipients=[DefaultCommunityRole("owner")],
        transitions=WorkflowTransitions(
            submitted="publishing",
            accepted="published",
            declined="draft",
            cancelled="draft",
        ),
    )
    delete_published_record = WorkflowRequest(
        requesters=[IfInState("published", [RecordOwners()])],
        recipients=[DefaultCommunityRole("owner")],
        transitions=WorkflowTransitions(
            submitted="deleting",
            accepted="deleted",
            declined="published",
            cancelled="published",
        ),
    )
    edit_published_record = WorkflowRequest(
        requesters=[IfInState("published", [RecordOwners()])],
        recipients=[AutoApprove()],
        transitions=WorkflowTransitions(),
    )
    secondary_community_submission = WorkflowRequest(
        requesters=[CommunityMembers()],
        recipients=[TargetCommunityRole("owner")],
        transitions=WorkflowTransitions(),
    )
    remove_secondary_community = WorkflowRequest(
        requesters=[CommunityMembers()],
        recipients=[TargetCommunityRole("owner")],
        transitions=WorkflowTransitions(),
    )
    initiate_community_migration = WorkflowRequest(
        requesters=[CommunityMembers()],
        recipients=[TargetCommunityRole("owner")],
        transitions=WorkflowTransitions(),
    )
    confirm_community_migration = WorkflowRequest(
        requesters=[SystemProcess()],
        recipients=[TargetCommunityRole("owner")],
        transitions=WorkflowTransitions(),
    )
    community_submission = WorkflowRequest(
        requesters=[
            IfNewRecord(
                then_=CommunityDefaultWorkflowPermissions.can_create,
                else_=[
                    # Note: this permission check can be called from /review url, that is
                    # inside review service's create method. The problem is that review
                    # service does not pass the original record - it fills the "record"
                    # parameter with a community. That's why we can not use IfInState
                    # and similar permission generators that depend on the record.
                    *[
                        IfRDMRecordPassed(
                            # the user has called the requests' create method directly
                            then_=[RequireAll(RecordOwners(), PrimaryCommunityRole(role))],
                            # the user went through the review flow which did not pass the record
                            else_=[PrimaryCommunityRole(role)],
                        )
                        for role in ["reader", "curator", "owner"]
                    ],
                ],
            )
        ],
        recipients=[],
    )


class PublishRequestsRecordOwnerInRecordCommunity(DefaultRequests):
    """Like DefaultRequests but record owner in record community can submit publish request."""

    publish_draft = WorkflowRequest(
        requesters=[IfInState("draft", [RecordOwnerInRecordCommunity()])],
        recipients=[DefaultCommunityRole("owner")],
        transitions=WorkflowTransitions(
            submitted="publishing",
            accepted="published",
            declined="draft",
            cancelled="draft",
        ),
    )


class PublishRequestsRecordOwnerInDefaultRecordCommunity(DefaultRequests):
    """Like DefaultRequests but record owner in default community can submit publish request."""

    publish_draft = WorkflowRequest(
        requesters=[IfInState("draft", [RecordOwnerInDefaultRecordCommunity()])],
        recipients=[DefaultCommunityRole("owner")],
        transitions=WorkflowTransitions(
            submitted="publishing",
            accepted="published",
            declined="draft",
            cancelled="draft",
        ),
    )


class NoRequests(WorkflowRequestPolicy):
    """No requests are possible."""

    publish_draft = WorkflowRequest(
        requesters=[],
        recipients=[DefaultCommunityRole("owner")],
        transitions=WorkflowTransitions(
            submitted="publishing",
            accepted="published",
            declined="draft",
            cancelled="draft",
        ),
    )
    delete_published_record = WorkflowRequest(
        requesters=[],
        recipients=[DefaultCommunityRole("owner")],
        transitions=WorkflowTransitions(
            submitted="deleting",
            accepted="deleted",
            declined="published",
            cancelled="published",
        ),
    )
    edit_published_record = WorkflowRequest(
        requesters=[],
        recipients=[AutoApprove()],
        transitions=WorkflowTransitions(),
    )
    secondary_community_submission = WorkflowRequest(
        requesters=[],
        recipients=[TargetCommunityRole("owner")],
        transitions=WorkflowTransitions(),
    )
    remove_secondary_community = WorkflowRequest(
        requesters=[],
        recipients=[TargetCommunityRole("owner")],
        transitions=WorkflowTransitions(),
    )


class ReviewTransitionsRequests(DefaultRequests):
    """Like DefaultRequests but the community submission review has workflow transitions.

    The target states are not reachable otherwise, so a test can tell an applied transition apart.
    """

    community_submission = WorkflowRequest(
        requesters=[AuthenticatedUser()],
        recipients=[],
        transitions=WorkflowTransitions(
            submitted="submitted",
            accepted="accepted",
            declined="declined",
            cancelled="cancelled",
        ),
    )


class IndividualDepositionWorkflowPermissions(DefaultWorkflowPermissions):
    """Individual deposition workflow permissions."""

    can_create = (AuthenticatedUser(),)
    can_review = (AuthenticatedUser(),)


class IndividualDepositionWorkflowRequestsPermissions(WorkflowRequestPolicy):
    """Individual deposition workflow requests permissions."""

    community_submission = WorkflowRequest(
        requesters=[AuthenticatedUser()],
        recipients=[],
    )


WORKFLOWS = [
    Workflow(
        code="default",
        label=_("Default workflow"),
        permission_policy_cls=TestCommunityWorkflowPermissions,
        request_policy_cls=DefaultRequests,
    ),
    Workflow(
        code="custom",
        label=_("For checking if workflow changed."),
        permission_policy_cls=TestWithCuratorCommunityWorkflowPermissions,
        request_policy_cls=DefaultRequests,
    ),
    Workflow(
        code="record_owner_in_record_community",
        label=_("For testing RecordOwnerInRecordCommunity generator."),
        permission_policy_cls=TestWithRecordOwnerInRecordCommunityWorkflowPermissions,
        request_policy_cls=PublishRequestsRecordOwnerInRecordCommunity,
    ),
    Workflow(
        code="record_owner_in_default_record_community",
        label=_("For testing RecordOwnerInDefaultRecordCommunity generator."),
        permission_policy_cls=TestWithRecordOwnerInDefaultRecordCommunityWorkflowPermissions,
        request_policy_cls=PublishRequestsRecordOwnerInDefaultRecordCommunity,
    ),
    Workflow(
        code="no",
        label=_("Can't do any requests."),
        permission_policy_cls=TestCommunityWorkflowPermissions,
        request_policy_cls=NoRequests,
    ),
    Workflow(
        code="review_transitions",
        label=_("For testing workflow state transitions in the review process."),
        permission_policy_cls=TestCommunityWorkflowPermissions,
        request_policy_cls=ReviewTransitionsRequests,
    ),
    Workflow(
        code="individual",
        label=_("Individual deposition workflow"),
        permission_policy_cls=IndividualDepositionWorkflowPermissions,
        request_policy_cls=IndividualDepositionWorkflowRequestsPermissions,
    ),
    Workflow(
        code="different_submit",
        label=_("Workflow for testing different can_submit_record (into community) policy"),
        permission_policy_cls=type(
            "DifferentSubmitWorkflowPermissions",
            (TestCommunityWorkflowPermissions,),
            {"can_submit_record": [UserGenerator("user1@example.org")]},
        ),
        request_policy_cls=DefaultRequests,
    ),
    Workflow(
        code="restricted_read",
        label=_("For testing that search respects read permissions."),
        permission_policy_cls=TestRestrictedReadWorkflowPermissions,
        request_policy_cls=DefaultRequests,
    ),
]


@pytest.fixture(scope="module")
def extra_entry_points(communities_model):
    """Force ``communities_model.register()`` to run before ``entry_points``.

    ``entry_points`` (module scope, from pytest-invenio) feeds ``create_app``.
    Without this dependency edge, pytest can build the app before
    ``communities_model`` (session scope) has run — the ``ModelImporter`` is
    not yet on ``sys.meta_path``, the model's Flask extension entry point is
    invisible when the app scans entry points, and ``app.extensions[base_name]``
    is never set. Any later test that touches ``record_service`` /
    ``published_record_with_community_factory`` then blows up in
    ``oarepo_model/presets/records_resources/proxy.py`` with
    ``KeyError: 'communities_test'``. The empty dict is fine — the only thing
    that matters is the ordering constraint.
    """
    return {}


@pytest.fixture(scope="module")
def create_app(instance_path, entry_points):
    """Application factory fixture."""
    return create_api


@pytest.fixture(scope="module")
def app_config(app_config):
    """Mimic an instance's configuration."""
    app_config["JSONSCHEMAS_HOST"] = "localhost"
    app_config["RECORDS_REFRESOLVER_CLS"] = "invenio_records.resolver.InvenioRefResolver"
    app_config["RECORDS_REFRESOLVER_STORE"] = "invenio_jsonschemas.proxies.current_refresolver_store"
    app_config["RATELIMIT_AUTHENTICATED_USER"] = "200 per second"
    app_config["SEARCH_HOSTS"] = [
        {
            "host": os.environ.get("OPENSEARCH_HOST", "localhost"),
            "port": os.environ.get("OPENSEARCH_PORT", "9200"),
        }
    ]
    # disable redis cache
    app_config["CACHE_TYPE"] = "SimpleCache"  # Flask-Caching related configs
    app_config["CACHE_DEFAULT_TIMEOUT"] = 300

    app_config["FILES_REST_STORAGE_CLASS_LIST"] = {
        "L": "Local",
        "F": "Fetch",
        "R": "Remote",
    }
    app_config["FILES_REST_DEFAULT_STORAGE_CLASS"] = "L"

    app_config["GLOBAL_SEARCH_MODELS"] = [
        {
            "model_service": "thesis.services.records.service.ThesisService",
            "service_config": "thesis.services.records.config.ThesisServiceConfig",
            "api_resource_config": "thesis.resources.records.config.ThesisResourceConfig",
        }
    ]

    app_config["OAREPO_REQUESTS_DEFAULT_RECEIVER"] = default_workflow_receiver_function
    app_config["WORKFLOWS"] = WORKFLOWS

    app_config["I18N_LANGUAGES"] = [
        ("cs", _("Czech")),
    ]

    """
    app_config["NOTIFICATIONS_BACKENDS"] = {
        EmailNotificationBackend.id: EmailNotificationBackend(),
    }

    app_config["NOTIFICATIONS_BUILDERS"] = {
        PublishDraftRequestAcceptNotificationBuilder.type: PublishDraftRequestAcceptNotificationBuilder,
        PublishDraftRequestSubmitNotificationBuilder.type: PublishDraftRequestSubmitNotificationBuilder,
    }
    always_merger.merge(app_config, VOCABULARIES_TEST_CONFIG)
    """

    app_config["MAIL_DEFAULT_SENDER"] = "test@invenio-rdm-records.org"

    app_config["INVENIO_RDM_ENABLED"] = True
    app_config["RDM_MODELS"] = (
        {
            "service_id": "thesis",
            # deprecated
            "model_service": "thesis.services.records.service.ThesisService",
            # deprecated
            "service_config": "thesis.services.records.config.ThesisServiceConfig",
            "api_service": "thesis.services.records.service.ThesisService",
            "api_service_config": "thesis.services.records.config.ThesisServiceConfig",
            "api_resource": "thesis.resources.records.resource.ThesisResource",
            "api_resource_config": ("thesis.resources.records.config.ThesisResourceConfig"),
            "ui_resource_config": "tests.ui.thesis.ThesisUIResourceConfig",
            "record_cls": "thesis.records.api.ThesisRecord",
            "pid_type": "thesis",
            "draft_cls": "thesis.records.api.ThesisDraft",
        },
    )

    app_config["COMMUNITIES_PERMISSION_POLICY"] = CommunityPermissionPolicy
    app_config["APP_THEME"] = ["oarepo", "semantic-ui"]

    return app_config


@pytest.fixture
def ui_serialized_community_role():
    def _ui_serialized_community(community_id: str) -> dict:
        return {
            "label": "Owner of My Community",
            "reference": {"community_role": f"{community_id}:owner"},
            "type": "community role",
        }

    return _ui_serialized_community
