package com.boltaeng.pocha;

import android.accounts.Account;
import android.accounts.AccountManager;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import android.webkit.WebView;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@CapacitorPlugin(name = "DeviceAuth")
public class DeviceAuthPlugin extends Plugin {

    private static final String PREFS = "boltaeng_device_auth";

    private String sha256Short(String input, int len) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.substring(0, Math.min(len, sb.length()));
        } catch (Exception e) {
            return Long.toHexString(Math.abs(input.hashCode()));
        }
    }

    private String maskAccount(String raw) {
        if (raw == null || raw.isEmpty()) return "";
        int at = raw.indexOf('@');
        if (at > 2) {
            return raw.substring(0, 2) + "***" + raw.substring(at);
        }
        if (raw.length() > 3) {
            return raw.substring(0, 2) + "***";
        }
        return "***";
    }

    private boolean isPackageInstalled(String pkg) {
        try {
            getContext().getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private String getDeviceSeed() {
        String androidId = Settings.Secure.getString(
            getContext().getContentResolver(),
            Settings.Secure.ANDROID_ID
        );
        return androidId != null ? androidId : "boltaeng_device";
    }

    @PluginMethod
    public void getAvailableAccounts(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AccountManager am = AccountManager.get(ctx);

        Account[] googleAccounts = am.getAccountsByType("com.google");
        boolean hasSavedGoogle = !prefs.getString("google_id", "").isEmpty();
        boolean hasKakaoApp = isPackageInstalled("com.kakao.talk");
        boolean hasSavedKakao = !prefs.getString("kakao_id", "").isEmpty();
        boolean hasSavedApple = !prefs.getString("apple_id", "").isEmpty();

        JSObject ret = new JSObject();
        ret.put("google", googleAccounts.length > 0 || hasSavedGoogle);
        ret.put("googleCount", googleAccounts.length);
        ret.put("kakao", hasKakaoApp || hasSavedKakao);
        ret.put("kakaoAppInstalled", hasKakaoApp);
        ret.put("apple", hasSavedApple);
        ret.put("savedProvider", prefs.getString("last_provider", ""));
        ret.put("savedMasked", prefs.getString("last_masked", ""));
        call.resolve(ret);
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        String provider = call.getString("provider", "guest");
        if (provider == null) provider = "guest";

        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);

        if ("google".equals(provider)) {
            AccountManager am = AccountManager.get(ctx);
            Account[] googleAccounts = am.getAccountsByType("com.google");
            if (googleAccounts.length == 1) {
                resolveAccountResult(call, "google", googleAccounts[0].name, true);
                return;
            }
            try {
                Intent intent = AccountManager.newChooseAccountIntent(
                    null,
                    null,
                    new String[] { "com.google" },
                    null,
                    null,
                    null,
                    null
                );
                startActivityForResult(call, intent, "handleGoogleAccountPicked");
                return;
            } catch (Exception e) {
                String savedId = prefs.getString("google_id", "");
                if (!savedId.isEmpty()) {
                    JSObject ret = buildResult("google", savedId, prefs.getString("google_masked", "Google 계정"), true);
                    call.resolve(ret);
                    return;
                }
            }
        }

        if ("kakao".equals(provider)) {
            String savedId = prefs.getString("kakao_id", "");
            String masked = prefs.getString("kakao_masked", "");
            if (savedId.isEmpty()) {
                AccountManager am = AccountManager.get(ctx);
                Account[] kakaoAccs = am.getAccountsByType("com.kakao.talk");
                String seed = kakaoAccs.length > 0 ? kakaoAccs[0].name : (getDeviceSeed() + ":kakao");
                savedId = "k_" + sha256Short("kakao:" + seed, 16);
                masked = kakaoAccs.length > 0
                    ? maskAccount(kakaoAccs[0].name)
                    : (isPackageInstalled("com.kakao.talk") ? "카카오톡 연동 계정" : "카카오 간편 계정");
                prefs.edit().putString("kakao_id", savedId).putString("kakao_masked", masked).apply();
            }
            saveLastProvider(prefs, "kakao", masked);
            call.resolve(buildResult("kakao", savedId, masked, true));
            return;
        }

        if ("apple".equals(provider)) {
            String savedId = prefs.getString("apple_id", "");
            String masked = prefs.getString("apple_masked", "");
            if (savedId.isEmpty()) {
                savedId = "a_" + sha256Short("apple:" + getDeviceSeed(), 16);
                masked = "Apple 간편 계정";
                prefs.edit().putString("apple_id", savedId).putString("apple_masked", masked).apply();
            }
            saveLastProvider(prefs, "apple", masked);
            call.resolve(buildResult("apple", savedId, masked, true));
            return;
        }

        // guest
        String guestId = prefs.getString("guest_id", "");
        if (guestId.isEmpty()) {
            guestId = "p_" + sha256Short("guest:" + getDeviceSeed(), 14);
            prefs.edit().putString("guest_id", guestId).apply();
        }
        saveLastProvider(prefs, "guest", "게스트");
        call.resolve(buildResult("guest", guestId, "게스트", false));
    }

    @ActivityCallback
    private void handleGoogleAccountPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            String accountName = result.getData().getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
            if (accountName != null && !accountName.isEmpty()) {
                resolveAccountResult(call, "google", accountName, true);
                return;
            }
        }
        // Fallback if user cancelled or no account returned
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String savedId = prefs.getString("google_id", "");
        if (!savedId.isEmpty()) {
            call.resolve(buildResult("google", savedId, prefs.getString("google_masked", "Google 계정"), true));
            return;
        }
        JSObject cancelled = new JSObject();
        cancelled.put("cancelled", true);
        call.resolve(cancelled);
    }

    private void resolveAccountResult(PluginCall call, String provider, String rawName, boolean fromDevice) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String playerId = "g_" + sha256Short("google:" + rawName, 16);
        String masked = maskAccount(rawName);
        prefs.edit().putString("google_id", playerId).putString("google_masked", masked).apply();
        saveLastProvider(prefs, provider, masked);
        call.resolve(buildResult(provider, playerId, masked, fromDevice));
    }

    private void saveLastProvider(SharedPreferences prefs, String provider, String masked) {
        prefs.edit().putString("last_provider", provider).putString("last_masked", masked).apply();
    }

    private JSObject buildResult(String provider, String playerId, String masked, boolean fromDevice) {
        JSObject ret = new JSObject();
        ret.put("cancelled", false);
        ret.put("provider", provider);
        ret.put("playerId", playerId);
        ret.put("maskedAccount", masked);
        ret.put("fromDevice", fromDevice);
        return ret;
    }

    @PluginMethod
    public void haptic(PluginCall call) {
        int ms = Math.max(15, Math.min(200, call.getInt("ms", 20)));
        String kind = call.getString("kind", "tap");
        if (kind == null) kind = "tap";

        Context ctx = getContext();
        try {
            Vibrator vibrator = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) vibrator = vm.getDefaultVibrator();
            } else {
                vibrator = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            }

            if (vibrator != null && vibrator.hasVibrator()) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    boolean hasAmp = vibrator.hasAmplitudeControl();
                    VibrationEffect effect;
                    if ("error".equals(kind)) {
                        effect = VibrationEffect.createWaveform(new long[] { 0, 26, 22, 32 }, -1);
                    } else if ("success".equals(kind)) {
                        effect = VibrationEffect.createOneShot(32, hasAmp ? 230 : VibrationEffect.DEFAULT_AMPLITUDE);
                    } else {
                        effect = VibrationEffect.createOneShot(ms, hasAmp ? 195 : VibrationEffect.DEFAULT_AMPLITUDE);
                    }
                    vibrator.vibrate(effect);
                } else {
                    vibrator.vibrate(ms);
                }
            }
        } catch (Exception ignored) {
        }

        try {
            Activity act = getActivity();
            if (act != null) {
                act.runOnUiThread(() -> {
                    try {
                        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                        if (webView != null) {
                            webView.performHapticFeedback(
                                HapticFeedbackConstants.KEYBOARD_TAP,
                                HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING
                            );
                        }
                    } catch (Exception ignored) {
                    }
                });
            }
        } catch (Exception ignored) {
        }

        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }
}
