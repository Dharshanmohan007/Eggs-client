import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, IndianRupee } from "lucide-react";
import { DeliveryBillingSummaryCard } from "../../components/delivery/DeliveryBillingSummaryCard.jsx";
import { PaymentEvidencePreviewModal } from "../../components/delivery/PaymentEvidencePreviewModal.jsx";
import { PaymentRecordsListCard } from "../../components/delivery/PaymentRecordsListCard.jsx";
import { PaymentSubmissionFormCard } from "../../components/delivery/PaymentSubmissionFormCard.jsx";
import { Alert, Badge, Button, Spinner } from "../../components/ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  getDeliveryPaymentStatusTone,
  getDeliveryStatusTone,
} from "../../utils/deliveryStatus.js";

export function DeliveryPaymentPage() {
  const { id } = useParams();
  const [state, setState] = useState({
    loading: true,
    overview: null,
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [evidencePayment, setEvidencePayment] = useState(null);

  const loadOverview = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const overview = await deliveryService.getDeliveryPaymentsOverview(id);
      setState({ loading: false, overview, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [id]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (state.loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner label="Loading payment summary" />
      </div>
    );
  }

  if (state.error || !state.overview?.delivery) {
    return (
      <div className="space-y-4">
        <Link to={`/delivery/deliveries/${id}`}>
          <Button variant="outline" size="lg" className="min-h-11">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Delivery</span>
          </Button>
        </Link>
        <Alert
          variant="error"
          action={
            <Button size="sm" variant="outline" onClick={loadOverview}>
              Retry
            </Button>
          }
        >
          {state.error?.message || "Unable to load delivery payment details."}
        </Alert>
      </div>
    );
  }

  const { delivery, financialSummary, payments, eligibility } = state.overview;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to={`/delivery/deliveries/${delivery.id}`}>
          <Button variant="outline" size="sm" className="min-h-10">
            <ArrowLeft className="h-4 w-4" />
            <span>Delivery Details</span>
          </Button>
        </Link>

        <div className="flex flex-wrap gap-1.5">
          <Badge tone={getDeliveryStatusTone(delivery.deliveryStatus)}>
            {delivery.deliveryStatus}
          </Badge>
          {financialSummary?.paymentStatus && (
            <Badge
              tone={getDeliveryPaymentStatusTone(
                financialSummary.paymentStatus
              )}
            >
              PAY: {financialSummary.paymentStatus}
            </Badge>
          )}
        </div>
      </div>

      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-ink-primary">
          <IndianRupee className="h-5 w-5" />
          <span>Payment Collection — {delivery.deliveryReference}</span>
        </h1>
        <p className="text-xs text-ink-secondary">
          {delivery.shopSnapshot?.shopName} ·{" "}
          {[delivery.shopSnapshot?.address, delivery.shopSnapshot?.city]
            .filter(Boolean)
            .join(", ")}
        </p>
      </div>

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      <DeliveryBillingSummaryCard
        financialSummary={financialSummary}
        eligibility={eligibility}
      />

      {eligibility?.isReconciledAndApproved &&
        eligibility?.pricingConfigured &&
        !eligibility?.canSubmitPayment && (
          <Alert
            variant={
              financialSummary?.paymentStatus === "PAID" ? "success" : "info"
            }
          >
            {financialSummary?.paymentStatus === "PAID"
              ? `Full approved amount (${formatPaiseToInr(
                  financialSummary.totalAmountDuePaise
                )}) has been verified. Delivery awaits warehouse return & closure.`
              : `No remaining submittable payment headroom (${formatPaiseToInr(
                  financialSummary?.pendingVerificationPaise ?? 0
                )} pending admin verification). If a pending submission is rejected, headroom opens automatically.`}
          </Alert>
        )}

      {eligibility?.canSubmitPayment && (
        <PaymentSubmissionFormCard
          key={`${delivery.id}-${financialSummary?.availableHeadroomPaise}-${payments?.length || 0}`}
          deliveryId={delivery.id}
          deliveryReference={delivery.deliveryReference}
          availableHeadroomPaise={eligibility.availableHeadroomPaise}
          onSuccess={(result) => {
            setFeedback({
              variant: "success",
              message: `Payment of ${formatPaiseToInr(
                result?.payment?.amountPaise
              )} (${result?.payment?.paymentMethod}) submitted for administrator verification.`,
            });
            void loadOverview();
          }}
        />
      )}

      <PaymentRecordsListCard
        payments={payments}
        onInspectEvidence={(payment) => setEvidencePayment(payment)}
        canVerify={false}
      />

      <PaymentEvidencePreviewModal
        payment={evidencePayment}
        open={Boolean(evidencePayment)}
        onClose={() => setEvidencePayment(null)}
      />
    </div>
  );
}
