# AWS operations

The team has selected Person 2's AWS account and authorized credential context for evaluation and deployment coordination. This decision replaces the need to provision a separate account for each workstream. It does not imply that credential files should be copied between teammates or shipped with the product.

## Verified configuration

| Setting | Recorded value or evidence |
|---|---|
| Account owner and access coordinator | Person 2, confirmed by the team |
| Region | `ap-southeast-1` |
| Inference profile | `global.anthropic.claude-opus-4-6-v1` |
| API | Bedrock Converse, without tools |
| Live access | Held-out v2 evaluation and two public replay fixtures completed against the selected account |
| Observed request quota | 5 requests per minute during the recorded evaluation |
| Evaluation pacing | Small batches with 15-second spacing |
| Review budget | At most 20 planned calls per 100 incoming turns for model selection |

Quotas are observations from the recorded run and should be checked again before a larger workload. The review budget is a policy volume target, not a deployed spend cap. Token usage is recorded; sponsored billing coverage has not been independently verified.

## Credentials and runtime access

Local evaluation uses the existing authorized AWS credential provider chain. The official AWS MCP server is preferred for agent-driven AWS work and was checked against the same selected account. The SDK environment includes `awscrt` for login-based credentials.

Person 2 coordinates access. Teammates should use authorized temporary sessions or delegated roles in that account. Never commit credentials, print session tokens, put AWS keys in browser code or include credential directories in the submission ZIP. For EC2 deployment, an instance role in the selected account is the preferred runtime identity; the deployment must verify its actual inference permissions.

## Hosted assessment checklist

Person 3 owns the deployed `/assess` route. Before marking hosted readiness complete, record:

- The HTTPS endpoint and deployed revision.
- A valid risky and benign request using the selected account and configured profile.
- Server-only credentials or runtime role; no provider secrets in client assets.
- Payload, timeout, request-rate and spend limits.
- Handling of denied access, quota errors and invalid model output.
- Request-body/transcript logging and persistence settings.
- Provider retention terms before enabling private-chat assessment.

Local SDK or MCP success does not satisfy these deployment checks. No public endpoint URL has been recorded in this repository.

## Billing and submission ownership

Person 2 should record whether the chosen account is covered by contest credits or another approved funding source. Account selection alone does not establish credit eligibility. Do not claim sponsored coverage from successful inference calls.

Personal-machine extension installation and the exact submission cutoff are separate delivery checks in the parent change. The [team handoff](team-handoff.md) lists the remaining evidence for task 1.3 without conflating these checks with model access.
