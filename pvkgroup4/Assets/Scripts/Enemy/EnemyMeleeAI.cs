using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class EnemyMelee : MonoBehaviour {
    public GameObject player;
    private Transform target;
    public float speed;
    // Start is called before the first frame update
    void Start() {
        target = GameObject.FindGameObjectWithTag("Player").GetComponent<Transform>();
    }

    // Update is called once per frame
    void Update() {
        // Kolla upp vector 2
        // Vector3.MoveTowards(enemy, player, speed)
        transform.position = Vector3.MoveTowards(transform.position, target.position, speed * Time.deltaTime);

        // Faces towards player
        float distanceToPlayer = Vector3.Distance(transform.position, target.position);

        // Keep rotating to face the player
        Vector3 directionToPlayer = (target.position - transform.position).normalized;
        Quaternion lookRotation = Quaternion.LookRotation(new Vector3(directionToPlayer.x, 0, directionToPlayer.z));
        transform.rotation = Quaternion.Slerp(transform.rotation, lookRotation, speed * Time.deltaTime);


    }
}
