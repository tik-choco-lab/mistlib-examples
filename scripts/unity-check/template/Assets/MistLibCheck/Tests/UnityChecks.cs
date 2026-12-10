using System;
using System.Collections;
using System.IO;
using MistLib;
using NUnit.Framework;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.TestTools;

// A domain reload (Enter/Exit Play Mode) restores only the position in a [UnityTest]
// coroutine, not its locals. State that must survive it lives in SessionState.
namespace MistLibCheck
{
    internal static class Check
    {
        public const double ExchangeSeconds = 60;
        public const double LingerSeconds = 2; // let the reply leave before exiting
        public const double QuietSeconds = 6;

        public static double Now => EditorApplication.timeSinceStartup;

        private static string LoadConfig()
        {
            var value = Environment.GetEnvironmentVariable("MISTLIB_CHECK_CONFIG");
            if (!string.IsNullOrWhiteSpace(value) && value.TrimStart().StartsWith("{")) return value;
            var path = string.IsNullOrWhiteSpace(value)
                ? Path.Combine(Application.dataPath, "../MistLibCheck/config.json")
                : value;
            Assert.IsTrue(File.Exists(path), "no config: start the browser peer first (" + path + ")");
            return File.ReadAllText(path).Trim();
        }

        // Adding the components in edit mode does not run Awake, so the serialized
        // fields are set before MistEngine first reads them.
        public static void PrepareScene()
        {
            var config = LoadConfig();
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var gameObject = new GameObject("MistLibCheck");
            var engine = new SerializedObject(gameObject.AddComponent<MistEngine>());
            engine.FindProperty("_roomId").stringValue = "text-chat";
            engine.FindProperty("_customNodeId").stringValue = "";
            engine.FindProperty("_useDefaultNostrConfig").boolValue = true;
            engine.FindProperty("_configJson").stringValue = config;
            engine.ApplyModifiedPropertiesWithoutUndo();
            gameObject.AddComponent<TutorialChat>();
            gameObject.AddComponent<MistCheckProbe>();
            Assert.IsTrue(EditorSceneManager.SaveScene(scene, "Assets/MistLibCheck/Generated.unity"));
        }

        public static bool Exchanged()
        {
            var probe = UnityEngine.Object.FindFirstObjectByType<MistCheckProbe>();
            return probe != null && probe.Connected && probe.Received;
        }

        // TutorialChat replies in the same dispatch that sets Received; the browser
        // peer decides whether the reply arrived.
        public static void AssertExchanged()
        {
            Assert.IsTrue(MistEngine.I != null && MistEngine.I.IsInitialized, "MistEngine did not initialize");
            var probe = UnityEngine.Object.FindFirstObjectByType<MistCheckProbe>();
            Assert.IsNotNull(probe, "probe missing");
            Assert.IsTrue(probe.Connected, "no PeerConnected within 60 s");
            Assert.IsTrue(probe.Received, "no Raw message within 60 s");
        }
    }

    public class FirstExchangeTest
    {
        [UnityTest, Timeout(300000)]
        public IEnumerator FirstExchange()
        {
            ErrorRecorder.Clear();
            Check.PrepareScene();
            yield return new EnterPlayMode();
            var deadline = Check.Now + Check.ExchangeSeconds;
            while (!Check.Exchanged() && Check.Now < deadline) yield return null;
            Check.AssertExchanged();
            var linger = Check.Now + Check.LingerSeconds;
            while (Check.Now < linger) yield return null;
            yield return new ExitPlayMode();
            ErrorRecorder.AssertNone();
            Debug.Log("MISTLIB_CHECK first-exchange ok");
        }

        [UnityTearDown]
        public IEnumerator TearDown()
        {
            if (Application.isPlaying) yield return new ExitPlayMode();
        }
    }

    public class PlayModeRepeatTest
    {
        private const string DoneKey = "MistLibCheck.done";
        private const string IdsKey = "MistLibCheck.ids";

        private static int Sessions()
        {
            var value = Environment.GetEnvironmentVariable("MISTLIB_CHECK_SESSIONS");
            if (string.IsNullOrEmpty(value)) return 5;
            Assert.IsTrue(int.TryParse(value, out var count) && count > 0, "MISTLIB_CHECK_SESSIONS must be a positive integer");
            return count;
        }

        [UnityTest, Timeout(1800000)]
        public IEnumerator RepeatedSessions()
        {
            ErrorRecorder.Clear();
            SessionState.SetInt(DoneKey, 0);
            SessionState.SetString(IdsKey, "\n");
            Check.PrepareScene();
            while (SessionState.GetInt(DoneKey, 0) < Sessions())
            {
                yield return new EnterPlayMode();
                var deadline = Check.Now + Check.ExchangeSeconds;
                while (!Check.Exchanged() && Check.Now < deadline) yield return null;
                Check.AssertExchanged();

                var ids = SessionState.GetString(IdsKey, "\n");
                Assert.IsFalse(ids.Contains("\n" + MistEngine.I.SelfId + "\n"), "node id reused from an earlier session");
                SessionState.SetString(IdsKey, ids + MistEngine.I.SelfId + "\n");

                var linger = Check.Now + Check.LingerSeconds;
                while (Check.Now < linger) yield return null;
                yield return new ExitPlayMode();
                var quiet = Check.Now + Check.QuietSeconds;
                while (Check.Now < quiet) yield return null;
                ErrorRecorder.AssertNone();

                SessionState.SetInt(DoneKey, SessionState.GetInt(DoneKey, 0) + 1);
                Debug.Log("MISTLIB_CHECK play-mode-repeat session " + SessionState.GetInt(DoneKey, 0) + " ok");
            }
            Debug.Log("MISTLIB_CHECK play-mode-repeat ok");
        }

        [UnityTearDown]
        public IEnumerator TearDown()
        {
            if (Application.isPlaying) yield return new ExitPlayMode();
        }
    }
}
