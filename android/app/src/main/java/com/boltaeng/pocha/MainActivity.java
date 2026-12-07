package com.boltaeng.pocha;

import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import android.os.Bundle;
import android.os.Process;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;
import java.security.MessageDigest;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
            this.bridge.getWebView().addJavascriptInterface(new PochaSecurityBridge(), "PochaSecurity");
        }
    }

    public class PochaSecurityBridge {
        @JavascriptInterface
        public String getAttestation(String nonce) {
            JSONObject obj = new JSONObject();
            try {
                String pkg = getPackageName();
                int userId = Process.myUid() / 100000;
                String filesDir = getFilesDir().getAbsolutePath();
                String certSha256 = getSigningCertSha256();
                boolean cloned = false;
                String cloneReason = "";

                if (!"com.boltaeng.pocha".equals(pkg)) {
                    cloned = true;
                    cloneReason = "패키지 이름이 변조되었습니다: " + pkg;
                } else if (userId != 0) {
                    cloned = true;
                    cloneReason = "복제 앱/듀얼 메신저 프로필(userId=" + userId + ")이 감지되었습니다.";
                } else {
                    String lowerDir = filesDir.toLowerCase();
                    String[] cloneMarkers = {"parallel", "dual", "virtual", "clone", "multi", "lbe", "dkplugin", "va_", "xposed", "shelter", "island"};
                    for (String marker : cloneMarkers) {
                        if (lowerDir.contains(marker)) {
                            cloned = true;
                            cloneReason = "가상/복제 앱 컨테이너(" + marker + ")가 감지되었습니다.";
                            break;
                        }
                    }
                    if (!cloned && !filesDir.startsWith("/data/user/0/" + pkg) && !filesDir.startsWith("/data/data/" + pkg)) {
                        cloned = true;
                        cloneReason = "비정상 앱 데이터 경로가 감지되었습니다.";
                    }
                }

                obj.put("packageName", pkg);
                obj.put("certSha256", certSha256);
                obj.put("userId", userId);
                obj.put("dataDir", filesDir);
                obj.put("cloned", cloned);
                obj.put("cloneReason", cloneReason);
                obj.put("nonce", nonce != null ? nonce : "");
            } catch (Exception e) {
                try {
                    obj.put("cloned", true);
                    obj.put("cloneReason", "무결성 검사 오류");
                } catch (Exception ignored) {}
            }
            return obj.toString();
        }

        private String getSigningCertSha256() {
            try {
                PackageManager pm = getPackageManager();
                String pkg = getPackageName();
                Signature[] sigs = null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    PackageInfo pi = pm.getPackageInfo(pkg, PackageManager.GET_SIGNING_CERTIFICATES);
                    if (pi.signingInfo != null) {
                        sigs = pi.signingInfo.hasMultipleSigners()
                                ? pi.signingInfo.getApkContentsSigners()
                                : pi.signingInfo.getSigningCertificateHistory();
                    }
                } else {
                    @SuppressWarnings("deprecation")
                    PackageInfo pi = pm.getPackageInfo(pkg, PackageManager.GET_SIGNATURES);
                    sigs = pi.signatures;
                }
                if (sigs == null || sigs.length == 0) return "";
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                byte[] digest = md.digest(sigs[0].toByteArray());
                StringBuilder sb = new StringBuilder();
                for (byte b : digest) {
                    sb.append(String.format("%02X", b));
                }
                return sb.toString();
            } catch (Exception e) {
                return "";
            }
        }
    }
}
