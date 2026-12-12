import { useRegisterAppForm } from "./use-register-app-form";
import { RegisterAppFormView } from "@/components/presentation/apps/register-app-form-view";

export function RegisterAppForm(props: Parameters<typeof useRegisterAppForm>[0]) {
    return <RegisterAppFormView {...useRegisterAppForm(props)} />;
}
