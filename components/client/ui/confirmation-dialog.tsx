import { useNativeDialog } from "./use-native-dialog";
import { ConfirmationDialogView, type ConfirmationDialogProps } from "@/components/presentation/ui/confirmation-dialog-view";

export function ConfirmationDialog(props: ConfirmationDialogProps) {
    const { ref, ...labels } = useNativeDialog();
    return <ConfirmationDialogView {...props} {...labels} dialogRef={ref} />;
}
