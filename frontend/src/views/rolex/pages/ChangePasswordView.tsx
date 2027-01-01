import { useState } from 'react'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import { apiChangePassword } from '@/services/StatementsService'
import { useSessionUser } from '@/store/authStore'
import {
    RpPage,
    RpFormCard,
    RpFormField,
    RpFormGroup,
} from '@/components/rolexpanel'

const ChangePasswordView = () => {
    const twoFactorOn = useSessionUser((state) =>
        Boolean(state.user.is_2fa_enabled),
    )
    const [oldPassword, setOldPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [otpCode, setOtpCode] = useState('')
    // The API asks for the authenticator code when 2FA is on; the field only shows then.
    const [needOtp, setNeedOtp] = useState(twoFactorOn)
    const [loading, setLoading] = useState(false)

    const handleSubmit = async () => {
        if (!oldPassword.trim()) {
            toast.push(
                <Notification title="Missing Password" type="warning">
                    Please enter your current administrative password.
                </Notification>,
            )
            return
        }

        if (newPassword !== confirmPassword) {
            toast.push(
                <Notification title="Mismatch" type="danger">
                    New password and confirmation do not match.
                </Notification>,
            )
            return
        }

        if (newPassword.length < 6) {
            toast.push(
                <Notification title="Weak Password" type="warning">
                    Password must be at least 6 characters long.
                </Notification>,
            )
            return
        }

        setLoading(true)
        try {
            const res = await apiChangePassword({
                old_password: oldPassword,
                new_password: newPassword,
                confirm_password: confirmPassword,
                otp_code: otpCode.trim() || undefined,
            })
            toast.push(
                <Notification title="Success" type="success">
                    {res.message || 'Password changed successfully!'}
                </Notification>,
            )
            setOldPassword('')
            setNewPassword('')
            setConfirmPassword('')
            setOtpCode('')
        } catch (err) {
            const detail = (
                err as { response?: { data?: { detail?: string } } }
            )?.response?.data?.detail
            if (detail && /2fa/i.test(detail)) setNeedOtp(true)
            toast.push(
                <Notification title="Update Failed" type="danger">
                    {detail || 'Failed to update password.'}
                </Notification>,
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <RpPage title="Change Password" crumbs={[{ label: 'Change Password' }]}>
            <RpFormCard
                title="Change"
                small="Password"
                submitLabel="Update"
                submitting={loading}
                onSubmit={handleSubmit}
                noBody
                raw
            >
                <RpFormGroup>
                    <div className="rp-row">
                        <RpFormField label="Old Password">
                            <input
                                type="password"
                                className="rp-input"
                                placeholder="Enter Password"
                                value={oldPassword}
                                autoComplete="current-password"
                                onChange={(e) => setOldPassword(e.target.value)}
                            />
                        </RpFormField>
                    </div>
                    <div className="rp-row">
                        <RpFormField label="Password">
                            <input
                                type="password"
                                className="rp-input"
                                placeholder="Enter Password"
                                value={newPassword}
                                autoComplete="new-password"
                                onChange={(e) => setNewPassword(e.target.value)}
                            />
                        </RpFormField>
                        <RpFormField label="Confirm Password">
                            <input
                                type="password"
                                className="rp-input"
                                placeholder="Re-Enter Password"
                                value={confirmPassword}
                                autoComplete="new-password"
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                            />
                        </RpFormField>
                        {needOtp || twoFactorOn ? (
                            <RpFormField label="2FA Code">
                                <input
                                    className="rp-input"
                                    placeholder="Enter 6-digit code"
                                    value={otpCode}
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    onChange={(e) => setOtpCode(e.target.value)}
                                />
                            </RpFormField>
                        ) : null}
                    </div>
                </RpFormGroup>
            </RpFormCard>
        </RpPage>
    )
}

export default ChangePasswordView
