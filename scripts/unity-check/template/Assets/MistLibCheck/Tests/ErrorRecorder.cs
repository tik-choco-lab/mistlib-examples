using System.Collections.Concurrent;
using NUnit.Framework;
using UnityEditor;
using UnityEngine;

namespace MistLibCheck
{
    // Collects errors and exceptions from any thread, across domain reloads.
    [InitializeOnLoad]
    internal static class ErrorRecorder
    {
        private const string Key = "MistLibCheck.errors";
        private static readonly ConcurrentQueue<string> Pending = new ConcurrentQueue<string>();

        static ErrorRecorder()
        {
            Application.logMessageReceivedThreaded += OnLog;
            AssemblyReloadEvents.beforeAssemblyReload += Flush;
        }

        private static void OnLog(string message, string stackTrace, LogType type)
        {
            if (type == LogType.Error || type == LogType.Exception || type == LogType.Assert) Pending.Enqueue(message);
        }

        private static void Flush()
        {
            var all = SessionState.GetString(Key, "");
            while (Pending.TryDequeue(out var message)) all += message + "\n";
            SessionState.SetString(Key, all);
        }

        public static void Clear()
        {
            while (Pending.TryDequeue(out _)) { }
            SessionState.SetString(Key, "");
        }

        public static void AssertNone()
        {
            Flush();
            Assert.AreEqual("", SessionState.GetString(Key, ""), "errors or exceptions were logged");
        }
    }
}
