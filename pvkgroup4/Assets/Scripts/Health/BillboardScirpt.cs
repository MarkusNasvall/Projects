using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class BillboardScript : MonoBehaviour
{
    public Transform cam;
    void Start()
    {
        cam = FindObjectOfType<Camera>().transform; // Find the main camera and assign it
    }


    void Update()
    {
        // Make the health bar face the camera by matching the camera's rotation
        transform.LookAt(transform.position + cam.forward);
    }
}
