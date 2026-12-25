import { useState } from "react";
import {
  Check,
  Copy,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  UserPlus,
  UserX,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Textarea,
} from "../ui/index.js";
import { shopService } from "../../services/shopService.js";
import { extractFieldErrors } from "../../utils/authHelpers.js";
import { formatIstDateTime } from "../../utils/deliveryStatus.js";

const buildDefaultProvisionForm = (shop) => ({
  fullName: shop?.ownerName || "",
  email: shop?.email || "",
  phone: shop?.phone || "",
  address: shop?.address || "",
});

export function ShopkeeperAccessCard({ shop, onUpdated }) {
  const [feedback, setFeedback] = useState(null);

  const [provisionOpen, setProvisionOpen] = useState(false);
  const [provisionForm, setProvisionForm] = useState(() =>
    buildDefaultProvisionForm(shop)
  );
  const [provisionFieldErrors, setProvisionFieldErrors] = useState({});
  const [provisionError, setProvisionError] = useState("");
  const [provisioning, setProvisioning] = useState(false);

  const [reissueOpen, setReissueOpen] = useState(false);
  const [reissueError, setReissueError] = useState("");
  const [reissuing, setReissuing] = useState(false);

  const [unlinkOpen, setUnlinkOpen] = useState(false);
  const [unlinkReason, setUnlinkReason] = useState("");
  const [unlinkFieldErrors, setUnlinkFieldErrors] = useState({});
  const [unlinkError, setUnlinkError] = useState("");
  const [unlinking, setUnlinking] = useState(false);

  const [handoverModal, setHandoverModal] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  if (!shop) {
    return null;
  }

  const owner = shop.ownerUser || null;
  const isShopActive = shop.status === "ACTIVE";
  const canReissueActivation =
    Boolean(owner) &&
    Boolean(owner.activationPending) &&
    owner.accountStatus === "ACTIVE";

  const openProvisionModal = () => {
    setFeedback(null);
    setProvisionForm(buildDefaultProvisionForm(shop));
    setProvisionFieldErrors({});
    setProvisionError("");
    setProvisionOpen(true);
  };

  const handleProvisionChange = (field) => (event) => {
    const value = event.target.value;
    setProvisionForm((prev) => ({ ...prev, [field]: value }));
    if (provisionFieldErrors[field]) {
      setProvisionFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleProvisionSubmit = async (event) => {
    event.preventDefault();
    setProvisionFieldErrors({});
    setProvisionError("");
    setProvisioning(true);

    try {
      const response = await shopService.provisionShopkeeper(shop.id, {
        fullName: provisionForm.fullName,
        email: provisionForm.email,
        phone: provisionForm.phone,
        address: provisionForm.address,
      });

      setProvisionOpen(false);
      setCopied(false);
      setCopyError("");
      setHandoverModal({
        mode: "PROVISIONED",
        recipientName: response.user?.fullName || provisionForm.fullName,
        recipientEmail: response.user?.email || provisionForm.email,
        activationSetup: response.activationSetup,
      });
      setFeedback({
        variant: "success",
        message:
          "Shopkeeper account provisioned and linked. Share the one-time activation link now.",
      });
      await onUpdated?.();
    } catch (error) {
      setProvisionFieldErrors(extractFieldErrors(error?.details));
      setProvisionError(
        error.message || "Unable to provision shopkeeper account"
      );
    } finally {
      setProvisioning(false);
    }
  };

  const handleReissueConfirm = async () => {
    setReissueError("");
    setReissuing(true);
    try {
      const response = await shopService.reissueShopkeeperActivation(shop.id);
      setReissueOpen(false);
      setCopied(false);
      setCopyError("");
      setHandoverModal({
        mode: "REISSUED",
        recipientName: response.user?.fullName || owner?.fullName || "",
        recipientEmail: response.user?.email || owner?.email || "",
        activationSetup: response.activationSetup,
      });
      setFeedback({
        variant: "success",
        message:
          "New one-time activation link generated. The previous activation link has been invalidated.",
      });
      await onUpdated?.();
    } catch (error) {
      setReissueError(
        error.message || "Unable to reissue shopkeeper activation link"
      );
    } finally {
      setReissuing(false);
    }
  };

  const openUnlinkModal = () => {
    setUnlinkReason("");
    setUnlinkFieldErrors({});
    setUnlinkError("");
    setUnlinkOpen(true);
  };

  const handleUnlinkSubmit = async (event) => {
    event.preventDefault();
    setUnlinkFieldErrors({});
    setUnlinkError("");

    const trimmed = unlinkReason.trim();
    if (trimmed.length < 3) {
      setUnlinkFieldErrors({
        reason: "Reason must be at least 3 characters",
      });
      return;
    }

    setUnlinking(true);
    try {
      await shopService.unlinkShopkeeper(shop.id, trimmed);
      setUnlinkOpen(false);
      setFeedback({
        variant: "success",
        message:
          "Shopkeeper account unlinked, suspended, and active sessions revoked.",
      });
      await onUpdated?.();
    } catch (error) {
      setUnlinkFieldErrors(extractFieldErrors(error?.details));
      setUnlinkError(error.message || "Unable to unlink shopkeeper account");
    } finally {
      setUnlinking(false);
    }
  };

  const handleCopyActivationLink = async () => {
    const url = handoverModal?.activationSetup?.activationUrl;
    if (!url) return;
    setCopyError("");
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopyError(
        "Automatic clipboard copy failed. Please select and copy the link manually."
      );
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Shopkeeper Portal Access</CardTitle>
              <CardDescription>
                Strict one-to-one shopkeeper linkage and activation handover
              </CardDescription>
            </div>
            {owner ? (
              <Badge tone={owner.activationPending ? "warning" : "success"}>
                {owner.activationPending ? "Pending Activation" : "Activated"}
              </Badge>
            ) : (
              <Badge tone="neutral">Unlinked</Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {feedback && (
            <Alert variant={feedback.variant}>{feedback.message}</Alert>
          )}

          {!owner ? (
            <div className="space-y-3">
              <p className="text-sm text-ink-secondary">
                No shopkeeper account is currently linked to this shop. Provision
                a dedicated portal account so the shopkeeper can activate
                access with a one-time setup link.
              </p>

              {!isShopActive && (
                <Alert variant="warning" title="Shop is INACTIVE">
                  Only ACTIVE shops can be linked to a new shopkeeper account.
                  Reactivate this shop first before provisioning access.
                </Alert>
              )}

              <Button
                type="button"
                onClick={openProvisionModal}
                disabled={!isShopActive}
              >
                <UserPlus className="h-4 w-4" />
                Provision Shopkeeper
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 rounded-md border border-line bg-surface-subtle p-3.5 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-ink-muted">Shopkeeper Name</p>
                  <p className="font-medium text-ink-primary">
                    {owner.fullName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Account Status</p>
                  <div className="mt-0.5">
                    <Badge
                      tone={
                        owner.accountStatus === "ACTIVE" ? "success" : "warning"
                      }
                    >
                      {owner.accountStatus}
                    </Badge>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Email</p>
                  <p className="break-all text-ink-primary">{owner.email}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Phone</p>
                  <p className="tabular-nums text-ink-primary">{owner.phone}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Activation State</p>
                  <p className="text-ink-primary">
                    {owner.activationPending
                      ? "Awaiting first-time password setup"
                      : `Activated${
                          owner.activatedAt
                            ? ` on ${formatIstDateTime(owner.activatedAt)}`
                            : ""
                        }`}
                  </p>
                </div>
                {owner.lastLoginAt && (
                  <div>
                    <p className="text-xs text-ink-muted">Last Sign-In</p>
                    <p className="tabular-nums text-ink-primary">
                      {formatIstDateTime(owner.lastLoginAt)}
                    </p>
                  </div>
                )}
              </div>

              <p className="text-xs text-ink-secondary">
                Activation links are single-use, valid for 24 hours, and never
                retrieved after closing the handover window. If an unactivated
                link expired or was misplaced, reissue a new link.
              </p>

              <div className="flex flex-wrap gap-2">
                {canReissueActivation && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReissueError("");
                      setReissueOpen(true);
                    }}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Reissue Activation Link
                  </Button>
                )}

                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={openUnlinkModal}
                >
                  <UserX className="h-4 w-4" />
                  Unlink Shopkeeper
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Provision Shopkeeper Modal */}
      <Modal
        open={provisionOpen}
        onClose={() => !provisioning && setProvisionOpen(false)}
        title="Provision Shopkeeper Account"
        description={`Create and link a SHOPKEEPER portal login for ${shop.shopName}`}
      >
        <form onSubmit={handleProvisionSubmit} className="space-y-4">
          {provisionError && (
            <Alert variant="error" title="Provisioning failed">
              {provisionError}
            </Alert>
          )}

          <Alert variant="info">
            No temporary password is set here. A single-use 24-hour activation
            link will be displayed once after creation for the shopkeeper to
            choose their own password.
          </Alert>

          <Input
            label="Full Name"
            required
            value={provisionForm.fullName}
            onChange={handleProvisionChange("fullName")}
            error={provisionFieldErrors.fullName}
            placeholder="Shopkeeper full name"
          />

          <Input
            label="Email Address"
            type="email"
            required
            value={provisionForm.email}
            onChange={handleProvisionChange("email")}
            error={provisionFieldErrors.email}
            placeholder="shopkeeper@example.com"
          />

          <Input
            label="Phone Number"
            required
            value={provisionForm.phone}
            onChange={handleProvisionChange("phone")}
            error={provisionFieldErrors.phone}
            placeholder="+91 9876543210"
          />

          <Textarea
            label="Address"
            rows={2}
            value={provisionForm.address}
            onChange={handleProvisionChange("address")}
            error={provisionFieldErrors.address}
            placeholder="Optional contact address"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setProvisionOpen(false)}
              disabled={provisioning}
            >
              Cancel
            </Button>
            <Button type="submit" loading={provisioning}>
              Create & Generate Link
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Reissue Activation Modal */}
      <Modal
        open={reissueOpen}
        onClose={() => !reissuing && setReissueOpen(false)}
        title="Reissue Activation Link"
        description={`Generate a new one-time activation link for ${
          owner?.email || "this shopkeeper"
        }`}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReissueOpen(false)}
              disabled={reissuing}
            >
              Cancel
            </Button>
            <Button
              type="button"
              loading={reissuing}
              onClick={handleReissueConfirm}
            >
              Confirm Reissue
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-ink-secondary">
          {reissueError && <Alert variant="error">{reissueError}</Alert>}
          <p>
            Issuing a new activation link immediately invalidates any prior
            unused activation link for this account and starts a new 24-hour
            expiration window.
          </p>
        </div>
      </Modal>

      {/* Confirm Unlink Shopkeeper Modal */}
      <Modal
        open={unlinkOpen}
        onClose={() => !unlinking && setUnlinkOpen(false)}
        title="Unlink Shopkeeper Account"
        description={`Disconnect ${owner?.fullName || "the shopkeeper"} from ${
          shop.shopName
        }`}
      >
        <form onSubmit={handleUnlinkSubmit} className="space-y-4">
          {unlinkError && <Alert variant="error">{unlinkError}</Alert>}

          <Alert variant="warning" title="Immediate session revocation">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Unlinking clears this shop&apos;s portal owner, suspends the
                shopkeeper user account, and revokes all active sessions. All
                past deliveries and audit history remain intact.
              </span>
            </div>
          </Alert>

          <Textarea
            label="Mandatory Reason"
            required
            rows={3}
            value={unlinkReason}
            onChange={(e) => {
              setUnlinkReason(e.target.value);
              if (unlinkFieldErrors.reason) {
                setUnlinkFieldErrors({});
              }
            }}
            error={unlinkFieldErrors.reason}
            placeholder="e.g., Shop ownership transferred to new manager"
            hint="Minimum 3 characters; recorded in the audit trail."
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setUnlinkOpen(false)}
              disabled={unlinking}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={unlinking}>
              Confirm Unlink
            </Button>
          </div>
        </form>
      </Modal>

      {/* One-Time Activation Link Handover Modal */}
      <Modal
        open={Boolean(handoverModal)}
        onClose={() => setHandoverModal(null)}
        title={
          handoverModal?.mode === "REISSUED"
            ? "New One-Time Activation Link Ready"
            : "Shopkeeper Activation Link Ready"
        }
        description="Copy and share this activation link securely with the shopkeeper"
        maxWidthClass="max-w-xl"
        footer={
          <Button type="button" onClick={() => setHandoverModal(null)}>
            Done
          </Button>
        }
      >
        {handoverModal?.activationSetup && (
          <div className="space-y-4">
            <Alert variant="warning" title="Shown once only">
              This activation link cannot be retrieved again after you close
              this dialog. It expires after{" "}
              {handoverModal.activationSetup.ttlHours || 24} hours and works
              only once.
            </Alert>

            <div className="grid grid-cols-1 gap-2 rounded-md border border-line bg-surface-subtle p-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-ink-muted">Recipient</p>
                <p className="font-medium text-ink-primary">
                  {handoverModal.recipientName}
                </p>
                <p className="text-xs text-ink-secondary">
                  {handoverModal.recipientEmail}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Expires At (IST)</p>
                <p className="tabular-nums font-medium text-ink-primary">
                  {formatIstDateTime(handoverModal.activationSetup.expiresAt)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="shopkeeper-activation-url"
                className="flex items-center gap-1.5 text-sm font-medium text-ink-primary"
              >
                <KeyRound className="h-4 w-4 text-brand-primary" />
                One-Time Activation URL
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="shopkeeper-activation-url"
                  type="text"
                  readOnly
                  value={handoverModal.activationSetup.activationUrl || ""}
                  className="min-h-10 flex-1 select-all rounded-md border border-line-strong bg-surface-subtle px-3 py-2 font-mono text-xs text-ink-primary focus:border-brand-primary focus:outline-none"
                />
                <Button
                  type="button"
                  variant={copied ? "success" : "secondary"}
                  onClick={handleCopyActivationLink}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Link
                    </>
                  )}
                </Button>
              </div>
              {copyError && (
                <p role="alert" className="text-xs text-status-error">
                  {copyError}
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
