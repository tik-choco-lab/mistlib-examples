using MistLib;
using UnityEngine;

// Observes what the engine delivers to the components on this GameObject.
public class MistCheckProbe : MonoBehaviour
{
    public bool Connected { get; private set; }
    public bool Received { get; private set; }

    private void Start() => MistEngine.I.OnRoomEvent += OnRoomEvent;

    private void OnDestroy()
    {
        if (MistEngine.I != null) MistEngine.I.OnRoomEvent -= OnRoomEvent;
    }

    private void OnRoomEvent(uint type, string from, byte[] data, string room)
    {
        if (type == (uint)MistLibMessageType.PeerConnected) Connected = true;
        if (type == (uint)MistLibMessageType.Raw) Received = true;
    }
}
